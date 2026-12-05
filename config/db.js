const mongoose = require('mongoose');
const dns = require('node:dns');

// Use public DNS servers for reliable mongodb+srv SRV record resolution
dns.setServers(['8.8.8.8', '1.1.1.1']);

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error('MongoDB Connection Error: MONGO_URI is missing in .env');
      process.exit(1);
    }

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(`MongoDB Connected Successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
