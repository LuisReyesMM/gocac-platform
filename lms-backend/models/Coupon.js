const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  codigo: { type: String, required: true, unique: true, uppercase: true, trim: true, minlength: 3, maxlength: 32, match: /^[A-Z0-9_-]+$/ },
  descuento: { type: Number, required: true, min: 1, max: 100 },
  usos: { type: Number, default: 0 },
  activo: { type: Boolean, default: true },
  fechaCreacion: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Coupon', couponSchema);