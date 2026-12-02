require('dotenv').config();
throw new Error('Seed antiguo deshabilitado: no eliminar datos de cursos.');
const mongoose = require('mongoose');
const Course = require('./models/Course');

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Conectado a MongoDB. Limpiando el catálogo anterior...');
    await Course.deleteMany({}); 

    console.log('Insertando nuevos cursos con módulos de video...');
    
    // Plantilla de módulos para no repetir tanto código
    const modulosDeEjemplo = [
      {
        titulo: "Módulo 1: Conceptos Básicos",
        clases: [
          { titulo: "1. Introducción al tema", duracion: "10:15", video: "https://www.youtube.com/embed/z9bZufPHFLU" },
          { titulo: "2. Herramientas necesarias", duracion: "14:20", video: "https://www.youtube.com/embed/FZNXSNXk2h8" }
        ]
      },
      {
        titulo: "Módulo 2: Práctica",
        clases: [
          { titulo: "3. Tu primer ejercicio", duracion: "22:00", video: "https://www.youtube.com/embed/z9bZufPHFLU" },
          { titulo: "4. Consejos de expertos", duracion: "08:45", video: "https://www.youtube.com/embed/dQw4w9WgXcQ" } // ¡Dejamos un Rickroll de sorpresa!
        ]
      }
    ];

    const cursos = [
      {
        title: "Análisis de datos de Google",
        partnerName: "Google",
        partnerLogo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg",
        image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80",
        type: "Certificado profesional",
        rating: 4.8,
        modulos: modulosDeEjemplo
      },
      {
        title: "Ciencia de Datos con Python",
        partnerName: "IBM",
        partnerLogo: "https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg",
        image: "https://images.unsplash.com/photo-1518186285589-2f7649de83e0?auto=format&fit=crop&w=400&q=80",
        type: "Certificado profesional",
        rating: 4.7,
        modulos: modulosDeEjemplo
      },
      {
        title: "Desarrollador Front-End",
        partnerName: "Meta",
        partnerLogo: "https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg",
        image: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=400&q=80",
        type: "Certificado profesional",
        rating: 4.9,
        modulos: modulosDeEjemplo
      }
    ];

    await Course.insertMany(cursos);
    console.log('¡Catálogo con módulos guardado exitosamente en la nube! 🚀');
    process.exit(); 
  })
  .catch(err => {
    console.error('Hubo un error:', err);
    process.exit(1);
  });