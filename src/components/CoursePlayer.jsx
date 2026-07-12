import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const CoursePlayer = ({ curso }) => {
  const [claseActivaId, setClaseActivaId] = useState('');
  const [videoIdActual, setVideoIdActual] = useState('');

  // Magia dinámica: Cuando el curso carga desde MongoDB, 
  // agarramos automáticamente el primer video del primer módulo para ponerle "Play"
  useEffect(() => {
    if (curso && curso.temario && curso.temario.length > 0) {
      const primeraClase = curso.temario[0].clases[0];
      if (primeraClase) {
        setClaseActivaId(primeraClase._id || primeraClase.id);
        setVideoIdActual(primeraClase.videoId);
      }
    }
  }, [curso]);

  // Pantalla de carga por si el internet del alumno está un poco lento
  if (!curso || !curso.temario) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-xl font-bold text-gray-500">Cargando tu clase...</p>
      </div>
    );
  }

  const cambiarClase = (id, videoId) => {
    setClaseActivaId(id);
    setVideoIdActual(videoId);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-64px)] bg-white border-t border-gray-200">
      
      {/* SECCIÓN IZQUIERDA: Reproductor de Video */}
      <div className="w-full lg:w-3/4 flex flex-col">
        
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <Link 
            to="/"
            className="text-sm text-blue-600 font-bold hover:text-blue-800 flex items-center gap-2 transition-colors"
          >
            ← Volver al catálogo
          </Link>
        </div>

        {/* Reproductor de YouTube Dinámico */}
        <div className="w-full bg-black aspect-video relative">
          {videoIdActual ? (
            <iframe 
              className="absolute top-0 left-0 w-full h-full"
              src={`https://www.youtube.com/embed/${videoIdActual}?autoplay=1&rel=0`} 
              title="Reproductor del curso" 
              frameBorder="0" 
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
              allowFullScreen
            ></iframe>
          ) : (
            <div className="flex items-center justify-center w-full h-full text-white">
              <p>Selecciona una clase del temario para comenzar</p>
            </div>
          )}
        </div>

        <div className="p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Descripción general de la clase</h2>
          <div className="border-b border-gray-200 mb-6 flex gap-8 text-sm font-medium">
            <button className="text-blue-600 border-b-2 border-blue-600 pb-4">Acerca de</button>
            <button className="text-gray-500 hover:text-gray-900 pb-4 transition-colors">Lecturas</button>
            <button className="text-gray-500 hover:text-gray-900 pb-4 transition-colors">Foro de discusión</button>
          </div>
          <p className="text-gray-700 leading-relaxed">
            {/* Aquí a futuro podrías poner la descripción real de la clase, por ahora dejamos este texto */}
            En esta lección exploraremos los conceptos fundamentales para asegurar que tengas una base sólida. Asegúrate de descargar los recursos adjuntos antes de realizar el cuestionario final.
          </p>
        </div>
      </div>

      {/* SECCIÓN DERECHA: Temario Dinámico desde MongoDB */}
      <div className="w-full lg:w-1/4 bg-white border-l border-gray-200 flex flex-col h-full lg:h-[calc(100vh-64px)] lg:overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h3 className="font-bold text-lg text-gray-900">Contenido del curso</h3>
        </div>
        
        <div>
          {curso.temario.map((modulo) => (
            <div key={modulo._id || modulo.id} className="border-b border-gray-200">
              <div className="bg-gray-50 p-4 font-bold text-gray-800 text-sm border-b border-gray-200">
                {modulo.titulo}
              </div>
              
              <div>
                {modulo.clases.map((clase) => {
                  const idClaseReal = clase._id || clase.id;
                  return (
                    <button
                      key={idClaseReal}
                      onClick={() => cambiarClase(idClaseReal, clase.videoId)}
                      className={`w-full text-left p-4 flex items-center justify-between text-sm hover:bg-gray-50 transition-colors ${
                        claseActivaId === idClaseReal ? 'bg-blue-50/50 border-l-4 border-blue-600' : 'border-l-4 border-transparent'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input type="checkbox" className="mt-1 w-4 h-4 rounded text-blue-600 border-gray-300 focus:ring-blue-500 cursor-pointer" />
                        <span className={claseActivaId === idClaseReal ? 'font-bold text-blue-800' : 'text-gray-700 font-medium'}>
                          {clase.titulo}
                        </span>
                      </div>
                      <span className="text-gray-500 text-xs shrink-0">{clase.duracion}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default CoursePlayer;