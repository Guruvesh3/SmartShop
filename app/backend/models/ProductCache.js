import mongoose from 'mongoose';

const productCacheSchema = new mongoose.Schema({
  cacheKey:  { type: String, unique: true, required: true },
  data:      { type: mongoose.Schema.Types.Mixed, required: true },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

// Auto-delete expired entries
productCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('ProductCache', productCacheSchema);
