const cloudinary = require('cloudinary').v2;
const multer = require('multer');
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = {
  _handleFile(req, file, callback) {
    let completed = false;
    const finish = (error, result) => {
      if (completed) return;
      completed = true;
      callback(error, result);
    };

    const stream = cloudinary.uploader.upload_stream({
      folder: 'gocac_preguntas',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }, (error, result) => {
      if (error) return finish(error);
      finish(null, {
        path: result.secure_url,
        filename: result.public_id,
        public_id: result.public_id,
        size: result.bytes
      });
    });

    file.stream.once('error', error => finish(error));
    stream.once('error', error => finish(error));
    file.stream.pipe(stream);
  },

  _removeFile(req, file, callback) {
    if (!file.public_id) return callback(null);
    cloudinary.uploader.destroy(file.public_id, { resource_type: 'image' })
      .then(() => callback(null))
      .catch(callback);
  }
};

const upload = multer({
  storage,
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

module.exports = upload;
