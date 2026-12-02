const mongoose = require('mongoose');

const refundSchema = new mongoose.Schema({
  stripeRefundId: { type: String, trim: true },
  amount: { type: Number, min: 0 },
  status: { type: String, trim: true },
  reason: { type: String, trim: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  amount: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  amountRefunded: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  currency: { type: String, required: true, lowercase: true, enum: ['mxn'] },
  status: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refund_pending', 'partially_refunded', 'refunded', 'disputed', 'chargeback_lost'],
    default: 'pending',
    index: true
  },
  idempotencyKey: { type: String, required: true, unique: true },
  stripeCheckoutSessionId: { type: String, sparse: true, unique: true },
  stripePaymentIntentId: { type: String, sparse: true, unique: true },
  stripeChargeId: { type: String, trim: true },
  stripeDisputeId: { type: String, trim: true },
  stripeRefundIds: [{ type: String, trim: true }],
  refunds: [refundSchema],
  couponCode: { type: String, trim: true, maxlength: 32, default: '' },
  checkoutUrl: { type: String, select: false },
  paidAt: Date,
  refundedAt: Date
}, { timestamps: true });

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
