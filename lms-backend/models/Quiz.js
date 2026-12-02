const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  // ¿A qué curso pertenece este mini-test?
  cursoId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Course', 
    required: true,
    trim: true,
    maxlength: 180
  },
  // ¿En qué clase exacta va a aparecer el test?
  claseTitulo: { 
    type: String, 
    required: true 
  },
  // La lista de preguntas del examen
  preguntas: [
    {
      preguntaTexto: { type: String, required: true, trim: true, maxlength: 500 },
      opciones: [{ type: String, required: true, trim: true, maxlength: 160 }], // Ej: ["Opcion A", "Opcion B", "Opcion C"]
      respuestaCorrectaIndex: { type: Number, required: true, min: 0, validate: Number.isInteger } // 0, 1, 2 o 3 para saber cuál es la buena
    }
  ],
  fechaCreacion: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Quiz', quizSchema);