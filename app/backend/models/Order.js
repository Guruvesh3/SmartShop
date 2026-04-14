import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  productId:     String,
  name:          String,
  image:         String,
  price:         Number,
  quantity:      { type: Number, default: 1 },
  affiliateUrl:  String,
  seller:        String,
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId:           { type: String, unique: true, required: true },
  userId:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  guestEmail:        { type: String, default: '' },
  items:             { type: [orderItemSchema], default: [] },
  total:             { type: Number, required: true },
  currency:          { type: String, default: 'INR' },

  // Shipping
  shippingName:      String,
  shippingAddress:   String,
  shippingCity:      String,
  shippingZip:       String,

  // Stripe
  stripePaymentIntentId: { type: String, default: '' },
  stripeChargeId:        { type: String, default: '' },

  // Status
  status: {
    type: String,
    enum: ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending',
  },
  fulfillmentStatus: {
    type: String,
    enum: ['unfulfilled', 'processing', 'fulfilled', 'failed'],
    default: 'unfulfilled',
  },
  fulfillmentNotes:  { type: String, default: '' },
  trackingUrl:       { type: String, default: '' },

  paidAt:            Date,
  shippedAt:         Date,
  deliveredAt:       Date,
}, { timestamps: true });

// Index for user lookups
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ stripePaymentIntentId: 1 });

export default mongoose.model('Order', orderSchema);
