const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  cursoId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true 
  },
  nombreAlumno: { 
    type: String, 
    required: true,
    default: 'Alumno GOCAC' 
  },
  texto: { 
    type: String, 
    required: true,
    trim: true,
    maxlength: 2000
  },
  imagenUrl: { 
    type: String, 
    required: false 
  },
  // 👇 AQUÍ ESTÁ EL APARTADO DE RESPUESTAS ACTUALIZADO 👇
  respuestas: [
    {
      autor: String, // Guardará el nombre de quien responde (alumno o maestro)
      rol: { type: String, default: 'alumno' }, 
      textoRespuesta: { type: String, trim: true, maxlength: 2000 },
      fecha: { type: Date, default: Date.now }
    }
  ],
  fechaCreacion: { 
    type: Date, 
    default: Date.now 
  }
});

questionSchema.index({ cursoId: 1, fechaCreacion: -1 });

module.exports = mongoose.model('Question', questionSchema);