const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  stripeSessionId: { type: String, required: true, unique: true, index: true },
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cursoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  amountTotal: { type: Number, required: true },
  couponCode: { type: String, default: '' },
  status: { type: String, enum: ['processing', 'completed'], default: 'processing' },
  fechaCreacion: { type: Date, default: Date.now },
  fechaCompletado: { type: Date }
});

module.exports = mongoose.model('Purchase', purchaseSchema);
