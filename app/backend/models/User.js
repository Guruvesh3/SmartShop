import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
  name:    { type: String, default: '' },
  address: { type: String, default: '' },
  city:    { type: String, default: '' },
  zip:     { type: String, default: '' },
}, { _id: false });

const cartItemSchema = new mongoose.Schema({
  productId:    String,
  productData:  mongoose.Schema.Types.Mixed, // snapshot of product at time of add
  quantity:     { type: Number, default: 1 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  googleId:   { type: String, unique: true, sparse: true },
  email:      { type: String, required: true, unique: true },
  password:   { type: String }, // For local auth
  name:       { type: String, default: '' },
  picture:    { type: String, default: '' },
  shipping:   { type: addressSchema, default: () => ({}) },
  cart:       { type: [cartItemSchema], default: [] },
  wishlist:   { type: [String], default: [] },
  role:       { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
