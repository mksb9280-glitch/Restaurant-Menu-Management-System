const express = require('express');
const mongoose = require('mongoose');
const MenuItem = require('../models/MenuItem');
const Category = require('../models/Category');
const auth = require('../middleware/auth');

const router = express.Router();

const isValidObjectId = (id) => {
  return (
    typeof id === 'string' &&
    mongoose.Types.ObjectId.isValid(id) &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
};

const isValidPrice = (price) => {
  return (
    typeof price === 'number' &&
    !Number.isNaN(price) &&
    Number.isFinite(price) &&
    price >= 0
  );
};

// POST /api/menu - Add a new food item (Protected)
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, price, category, imageUrl, isAvailable } =
      req.body || {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof description !== 'string' ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Food item name and description are required.',
      });
    }

    if (price === undefined || price === null || !isValidPrice(price)) {
      return res.status(400).json({
        success: false,
        message: 'Price is required and must be a non-negative number.',
      });
    }

    if (!isValidObjectId(category)) {
      return res.status(400).json({
        success: false,
        message: 'A valid category ID is required.',
      });
    }

    if (imageUrl !== undefined && typeof imageUrl !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Image URL must be a string.',
      });
    }

    if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be a boolean value.',
      });
    }

    // Ensure referenced category exists
    const existingCategory = await Category.findById(category);
    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: 'Referenced category not found.',
      });
    }

    const menuItem = await MenuItem.create({
      name: name.trim(),
      description: description.trim(),
      price,
      category,
      imageUrl: imageUrl !== undefined ? imageUrl.trim() : '',
      isAvailable: isAvailable !== undefined ? isAvailable : true,
    });

    await menuItem.populate('category', 'name description');

    return res.status(201).json({
      success: true,
      message: 'Menu item created successfully.',
      data: menuItem,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid menu item details.',
      });
    }

    console.error('Create menu item error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// GET /api/menu - Get all food items with populated category details (Public)
router.get('/', async (req, res) => {
  try {
    const menuItems = await MenuItem.find()
      .populate('category', 'name description')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: menuItems.length,
      data: menuItems,
    });
  } catch (error) {
    console.error('Get menu items error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// GET /api/menu/:id - Get a single food item by ID (Public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid menu item ID.',
      });
    }

    const menuItem = await MenuItem.findById(id).populate(
      'category',
      'name description'
    );

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: menuItem,
    });
  } catch (error) {
    console.error('Get single menu item error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// PUT /api/menu/:id - Update a food item (Protected)
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid menu item ID.',
      });
    }

    const { name, description, price, category, imageUrl, isAvailable } =
      req.body || {};
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Food item name must be a non-empty string.',
        });
      }
      updates.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Food item description must be a non-empty string.',
        });
      }
      updates.description = description.trim();
    }

    if (price !== undefined) {
      if (!isValidPrice(price)) {
        return res.status(400).json({
          success: false,
          message: 'Price must be a non-negative number.',
        });
      }
      updates.price = price;
    }

    if (category !== undefined) {
      if (!isValidObjectId(category)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid category ID.',
        });
      }

      const existingCategory = await Category.findById(category);
      if (!existingCategory) {
        return res.status(404).json({
          success: false,
          message: 'Referenced category not found.',
        });
      }

      updates.category = category;
    }

    if (imageUrl !== undefined) {
      if (typeof imageUrl !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Image URL must be a string.',
        });
      }
      updates.imageUrl = imageUrl.trim();
    }

    if (isAvailable !== undefined) {
      if (typeof isAvailable !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'isAvailable must be a boolean value.',
        });
      }
      updates.isAvailable = isAvailable;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one field to update.',
      });
    }

    const updatedItem = await MenuItem.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('category', 'name description');

    if (!updatedItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Menu item updated successfully.',
      data: updatedItem,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid menu item update data.',
      });
    }

    console.error('Update menu item error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// PATCH /api/menu/:id/availability - Update menu item availability (Protected)
router.patch('/:id/availability', auth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid menu item ID.',
      });
    }

    const { isAvailable } = req.body || {};

    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable is required and must be a boolean value (true or false).',
      });
    }

    const updatedItem = await MenuItem.findByIdAndUpdate(
      id,
      { isAvailable },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    ).populate('category', 'name description');

    if (!updatedItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Menu item availability updated successfully.',
      data: updatedItem,
    });
  } catch (error) {
    console.error('Update availability error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

// DELETE /api/menu/:id - Delete a food item (Protected)
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid menu item ID.',
      });
    }

    const deletedItem = await MenuItem.findByIdAndDelete(id);
    if (!deletedItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Menu item deleted successfully.',
    });
  } catch (error) {
    console.error('Delete menu item error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

module.exports = router;
