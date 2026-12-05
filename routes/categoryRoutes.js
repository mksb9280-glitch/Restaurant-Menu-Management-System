const express = require('express');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const MenuItem = require('../models/MenuItem');
const auth = require('../middleware/auth');

const router = express.Router();

const isValidObjectId = (id) => {
  return (
    typeof id === 'string' &&
    mongoose.Types.ObjectId.isValid(id) &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
};

const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// POST /api/categories - Add a new category (Protected)
router.post('/', auth, async (req, res) => {
  try {
    const { name, description } = req.body || {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof description !== 'string' ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Category name and description are required.',
      });
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    // Prevent duplicate category names (case-insensitive)
    const existingCategory = await Category.findOne({
      name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
    });
    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists.',
      });
    }

    const category = await Category.create({
      name: trimmedName,
      description: trimmedDescription,
    });

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists.',
      });
    }

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid category details.',
      });
    }

    console.error('Create category error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// GET /api/categories - Get all categories (Public)
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    console.error('Get categories error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// GET /api/categories/:id - Get a single category by ID (Public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID.',
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    console.error('Get single category error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// PUT /api/categories/:id - Update a category (Protected)
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID.',
      });
    }

    const { name, description } = req.body || {};
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Category name must be a non-empty string.',
        });
      }

      const trimmedName = name.trim();
      const duplicateCategory = await Category.findOne({
        _id: { $ne: id },
        name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
      });
      if (duplicateCategory) {
        return res.status(409).json({
          success: false,
          message: 'A category with this name already exists.',
        });
      }

      updates.name = trimmedName;
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Category description must be a non-empty string.',
        });
      }
      updates.description = description.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name or description to update.',
      });
    }

    const updatedCategory = await Category.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updatedCategory) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      data: updatedCategory,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists.',
      });
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category update data.',
      });
    }

    console.error('Update category error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// DELETE /api/categories/:id - Delete a category (Protected)
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID.',
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    // Prevent deleting a category that still has menu items linked to it
    const linkedMenuItem = await MenuItem.findOne({ category: id });
    if (linkedMenuItem) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category because menu items are assigned to it.',
      });
    }

    await Category.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    console.error('Delete category error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

module.exports = router;
