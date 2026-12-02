const mongoose = require('mongoose');

const stripeEventSchema = new mongoose.Schema({
  stripeEventId: { type: String, required: true, unique: true, trim: true },
  eventType: { type: String, required: true, trim: true },
  status: { type: String, enum: ['processing', 'processed'], default: 'processing' },
  processedAt: Date
}, { timestamps: true });

module.exports = mongoose.model('StripeEvent', stripeEventSchema);
