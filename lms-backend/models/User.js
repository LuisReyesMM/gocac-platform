const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  cargo: { type: String, default: '' },
  empresa: { type: String, default: '' },
  rol: { type: String, enum: ['alumno', 'maestro', 'admin'], default: 'alumno' },
  cursosComprados: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  progreso: [{ _id: false, cursoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' }, claseTitulo: String }],
  fechaRegistro: { type: Date, default: Date.now }
});

// 👇 CORRECCIÓN: Usamos solo async/await sin el parámetro 'next'
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

module.exports = mongoose.model('User', userSchema);