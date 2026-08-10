import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const CoursePlayer = ({ curso }) => {
  const primeraClase = curso?.temario?.[0]?.clases?.[0] || null;

  const [claseSeleccionadaId, setClaseSeleccionadaId] = useState('');

  if (!curso || !curso.temario) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="font-medium text-gray-600">
          Cargando tu clase...
        </p>
      </div>
    );
  }

  const todasLasClases = curso.temario.flatMap(
    (modulo) => modulo.clases || []
  );

  const claseSeleccionada =
    todasLasClases.find((clase) => {
      const id = clase._id || clase.id;
      return id === claseSeleccionadaId;
    }) || primeraClase;

  const claseActivaId =
    claseSeleccionada?._id ||
    claseSeleccionada?.id ||
    '';

  const videoIdActual =
    claseSeleccionada?.videoId || '';

  const cambiarClase = (id) => {
    setClaseSeleccionadaId(id);
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* SECCIÓN IZQUIERDA */}
      <div className="flex w-full flex-col lg:w-3/4">
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-bold text-blue-600 transition-colors hover:text-blue-800"
          >
            ← Volver al catálogo
          </Link>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {videoIdActual ? (
            <iframe
              className="absolute left-0 top-0 h-full w-full"
              src={`https://www.youtube.com/embed/${videoIdActual}?autoplay=1&rel=0`}
              title="Reproductor del curso"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white">
              <p>
                Selecciona una clase del temario para comenzar
              </p>
            </div>
          )}
        </div>

        <div className="p-8">
          <h2 className="mb-6 text-2xl font-bold text-gray-900">
            Descripción general de la clase
          </h2>

          <div className="mb-6 flex gap-8 border-b border-gray-200 text-sm font-medium">
            <button
              type="button"
              className="border-b-2 border-blue-600 pb-4 text-blue-600"
            >
              Acerca de
            </button>

            <button
              type="button"
              className="pb-4 text-gray-500 transition-colors hover:text-gray-900"
            >
              Lecturas
            </button>

            <button
              type="button"
              className="pb-4 text-gray-500 transition-colors hover:text-gray-900"
            >
              Foro de discusión
            </button>
          </div>

          <p className="leading-relaxed text-gray-700">
            En esta lección exploraremos los conceptos
            fundamentales para asegurar que tengas una base
            sólida. Asegúrate de descargar los recursos adjuntos
            antes de realizar el cuestionario final.
          </p>
        </div>
      </div>

      {/* SECCIÓN DERECHA */}
      <div className="flex h-full w-full flex-col border-l border-gray-200 bg-white lg:h-[calc(100vh-64px)] lg:w-1/4 lg:overflow-y-auto">
        <div className="border-b border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900">
            Contenido del curso
          </h3>
        </div>

        <div>
          {curso.temario.map((modulo) => (
            <div
              key={modulo._id || modulo.id}
              className="border-b border-gray-200"
            >
              <div className="border-b border-gray-200 bg-gray-50 p-4 text-sm font-bold text-gray-800">
                {modulo.titulo}
              </div>

              <div>
                {(modulo.clases || []).map((clase) => {
                  const idClaseReal =
                    clase._id || clase.id;

                  return (
                    <button
                      type="button"
                      key={idClaseReal}
                      onClick={() =>
                        cambiarClase(idClaseReal)
                      }
                      className={`flex w-full items-center justify-between border-l-4 p-4 text-left text-sm transition-colors hover:bg-gray-50 ${
                        claseActivaId === idClaseReal
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-transparent'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`${
                            claseActivaId === idClaseReal
                              ? 'font-bold text-blue-800'
                              : 'font-medium text-gray-700'
                          }`}
                        >
                          {clase.titulo}
                        </span>
                      </div>

                      <span className="shrink-0 text-xs text-gray-500">
                        {clase.duracion}
                      </span>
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