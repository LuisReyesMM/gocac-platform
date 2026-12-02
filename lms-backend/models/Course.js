const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  description: { type: String, required: false }, // ¡Nuevo!
  category: { type: String, required: false },    // ¡Nuevo!
  price: { type: Number, required: false, min: 0 },       // ¡Nuevo!
  partnerName: { type: String, required: true },
  partnerLogo: { type: String, required: false },
  image: { type: String, required: true },        // El guardia espera exactamente "image"
  type: { type: String, required: true },         // El guardia espera exactamente "type"
  rating: { type: Number, default: 0 },
  
  modulos: [
    {
      titulo: String,
      clases: [
        {
          titulo: String,
          duracion: String,
          video: String,
          videoId: String
        }
      ]
    }
  ]
});

module.exports = mongoose.model('Course', courseSchema);