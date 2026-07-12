const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');
require('dotenv').config();

// 1. Le damos las llaves a Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Configuramos la "bodega"
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'gocac_preguntas', // Así se llamará la carpeta dentro de tu Cloudinary
    allowed_formats: ['jpg', 'png', 'jpeg', 'webp'] // Solo aceptamos imágenes
  },
});

// 3. Creamos al "cartero" que usaremos en las rutas
const upload = multer({ storage: storage });

module.exports = upload;