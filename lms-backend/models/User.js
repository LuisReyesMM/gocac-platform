const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, minlength: 10, select: false },
  cargo: { type: String, default: '', trim: true, maxlength: 120 },
  empresa: { type: String, default: '', trim: true, maxlength: 160 },
  rol: { type: String, enum: ['alumno', 'maestro', 'admin'], default: 'alumno' },
  cursosComprados: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  fechaRegistro: { type: Date, default: Date.now }
});

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

module.exports = mongoose.model('User', userSchema);
