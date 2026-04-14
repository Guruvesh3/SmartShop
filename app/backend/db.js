import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smartshop';

let isConnected = false;

export async function connectDB() {
  if (isConnected) return;

  try {
    await mongoose.connect(MONGODB_URI);
    isConnected = true;
    console.log('✅ MongoDB connected:', MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@'));
  } catch (err) {
    console.warn('⚠️  MongoDB connection failed:', err.message);
    console.warn('   Falling back to in-memory storage.');
    console.warn('   To use MongoDB, install it or set MONGODB_URI in .env');
    isConnected = false;
  }

  return isConnected;
}

export function isDBConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}
