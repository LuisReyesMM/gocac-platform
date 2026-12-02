const cloudinary = require('cloudinary').v2;
const multer = require('multer');
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

function hasValidImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer)) return false;
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return isJpeg || isPng || isWebp;
}

function uploadImage(buffer) {
  if (!hasValidImageSignature(buffer)) {
    const error = new Error('El archivo no contiene una imagen JPEG, PNG o WEBP válida');
    error.status = 400;
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder: 'gocac_preguntas',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }, (error, result) => {
      if (error) return reject(error);
      resolve({
        path: result.secure_url,
        filename: result.public_id,
        public_id: result.public_id,
        size: result.bytes
      });
    });
    stream.once('error', reject);
    stream.end(buffer);
  });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10, parts: 12 },
  fileFilter: (req, file, callback) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      const error = new Error('Solo se permiten imágenes JPEG, PNG o WEBP');
      error.status = 400;
      return callback(error);
    }
    callback(null, true);
  }
});

upload.uploadImage = uploadImage;
module.exports = upload;
