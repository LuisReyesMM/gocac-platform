import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  Link,
  useParams,
} from 'react-router-dom';

import Certificado from '../components/Certificado';
import {
  API_BASE,
  authFetch,
} from '../lib/api';

import { useAuth } from '../context/AuthContext';

const Classroom = () => {
  const { user } = useAuth();
  const { id } = useParams();

  const [curso, setCurso] = useState(null);
  const [claseActiva, setClaseActiva] = useState(null);
  const [cargando, setCargando] = useState(true);

  const [preguntas, setPreguntas] = useState([]);
  const [nuevaPregunta, setNuevaPregunta] = useState('');
  const [imagenAdjunta, setImagenAdjunta] = useState(null);
  const [enviandoPregunta, setEnviandoPregunta] = useState(false);
  const [textosRespuestas, setTextosRespuestas] = useState({});

  const [quiz, setQuiz] = useState(null);
  const [respuestasAlumno, setRespuestasAlumno] = useState({});
  const [resultadoQuiz, setResultadoQuiz] = useState(null);
  const [buscandoQuiz, setBuscandoQuiz] = useState(false);

  const [clasesAprobadas, setClasesAprobadas] = useState([]);
  const [modalCertificado, setModalCertificado] = useState(false);

  const cargarPreguntas = useCallback(async () => {
    try {
      const res = await authFetch(
        `${API_BASE}/preguntas/curso/${id}`
      );

      if (!res.ok) {
        return;
      }

      const data = await res.json();

      setPreguntas(
        Array.isArray(data) ? data : []
      );
    } catch (error) {
      console.error(
        'Error al cargar consultas:',
        error
      );
    }
  }, [id]);

  useEffect(() => {
    let activo = true;

    const cargarCurso = async () => {
      try {
        const respuesta = await authFetch(
          `${API_BASE}/cursos/${id}/contenido`
        );

        if (!respuesta.ok) {
          throw new Error(
            'No se pudo cargar el curso'
          );
        }

        const datos = await respuesta.json();

        if (!activo) {
          return;
        }

        setCurso(datos);

        const primeraClase =
          datos?.modulos?.[0]?.clases?.[0] || null;

        setClaseActiva(primeraClase);
      } catch (error) {
        console.error(
          'Error al cargar la clase:',
          error
        );

        if (activo) {
          setCurso(null);
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    cargarCurso();
    cargarPreguntas();

    try {
      const aprobadasGuardadas =
        JSON.parse(
          localStorage.getItem(
            `aprobadas_${id}`
          )
        ) || [];

      setClasesAprobadas(
        Array.isArray(aprobadasGuardadas)
          ? aprobadasGuardadas
          : []
      );
    } catch {
      setClasesAprobadas([]);
    }

    return () => {
      activo = false;
    };
  }, [id, cargarPreguntas]);

  useEffect(() => {
    if (!curso || !claseActiva) {
      return undefined;
    }

    let activo = true;

    setBuscandoQuiz(true);

    const cargarQuiz = async () => {
      try {
        const res = await authFetch(
          `${API_BASE}/quizzes/${curso._id}/${encodeURIComponent(
            claseActiva.titulo
          )}`
        );

        if (!activo) {
          return;
        }

        if (!res.ok) {
          setQuiz(null);
          setResultadoQuiz(null);
          setRespuestasAlumno({});
          return;
        }

        const data = await res.json();

        if (!activo) {
          return;
        }

        if (data && !data.message) {
          setQuiz(data);
        } else {
          setQuiz(null);
        }

        setResultadoQuiz(null);
        setRespuestasAlumno({});
      } catch (error) {
        console.error(
          'Error al buscar el examen:',
          error
        );

        if (activo) {
          setQuiz(null);
          setResultadoQuiz(null);
          setRespuestasAlumno({});
        }
      } finally {
        if (activo) {
          setBuscandoQuiz(false);
        }
      }
    };

    cargarQuiz();

    return () => {
      activo = false;
    };
  }, [curso, claseActiva]);

  const handleMarcarCompletada = useCallback(() => {
    if (
      !curso ||
      !claseActiva ||
      clasesAprobadas.includes(
        claseActiva.titulo
      )
    ) {
      return;
    }

    const nuevasAprobadas = [
      ...clasesAprobadas,
      claseActiva.titulo,
    ];

    setClasesAprobadas(
      nuevasAprobadas
    );

    localStorage.setItem(
      `aprobadas_${curso._id}`,
      JSON.stringify(
        nuevasAprobadas
      )
    );
  }, [
    curso,
    claseActiva,
    clasesAprobadas,
  ]);

  useEffect(() => {
    if (
      !claseActiva ||
      clasesAprobadas.includes(
        claseActiva.titulo
      ) ||
      buscandoQuiz ||
      quiz !== null
    ) {
      return undefined;
    }

    const timer = setTimeout(() => {
      handleMarcarCompletada();
    }, 4000);

    return () => {
      clearTimeout(timer);
    };
  }, [
    claseActiva,
    clasesAprobadas,
    buscandoQuiz,
    quiz,
    handleMarcarCompletada,
  ]);

  const handleCrearExamenMagico = async () => {
    if (!curso || !claseActiva) {
      return;
    }

    try {
      const res = await authFetch(
        `${API_BASE}/quizzes`,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
          },
          body: JSON.stringify({
            cursoId: curso._id,
            claseTitulo:
              claseActiva.titulo,
            preguntas: [
              {
                preguntaTexto:
                  `Pregunta de prueba técnica para: ${claseActiva.titulo}. Seleccione la opción correcta:`,

                opciones: [
                  'Opción A',
                  'Opción B (Correcta)',
                  'Opción C',
                  'Opción D',
                ],

                respuestaCorrectaIndex: 1,
              },
            ],
          }),
        }
      );

      if (res.ok) {
        window.location.reload();
      }
    } catch (error) {
      console.error(
        'Error de conexión:',
        error
      );
    }
  };

  const handleEnviarPregunta = async (e) => {
    e.preventDefault();

    if (
      !curso ||
      !nuevaPregunta.trim()
    ) {
      return;
    }

    setEnviandoPregunta(true);

    const formData = new FormData();

    formData.append(
      'cursoId',
      curso._id
    );

    formData.append(
      'texto',
      nuevaPregunta.trim()
    );

    if (imagenAdjunta) {
      formData.append(
        'imagen',
        imagenAdjunta
      );
    }

    try {
      const res = await authFetch(
        `${API_BASE}/preguntas`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (res.ok) {
        setNuevaPregunta('');
        setImagenAdjunta(null);

        const input =
          document.getElementById(
            'file-upload'
          );

        if (input) {
          input.value = '';
        }

        await cargarPreguntas();
      }
    } catch (error) {
      console.error(
        'Error en el envío:',
        error
      );
    } finally {
      setEnviandoPregunta(false);
    }
  };

  const handleCambioRespuesta = (
    preguntaId,
    texto
  ) => {
    setTextosRespuestas(
      (anteriores) => ({
        ...anteriores,
        [preguntaId]: texto,
      })
    );
  };

  const handleEnviarRespuesta = async (
    preguntaId
  ) => {
    const texto =
      textosRespuestas[
        preguntaId
      ];

    if (
      !texto ||
      !texto.trim()
    ) {
      return;
    }

    try {
      const res = await authFetch(
        `${API_BASE}/preguntas/${preguntaId}/responder`,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
          },
          body: JSON.stringify({
            textoRespuesta:
              texto.trim(),
          }),
        }
      );

      if (res.ok) {
        setTextosRespuestas(
          (anteriores) => ({
            ...anteriores,
            [preguntaId]: '',
          })
        );

        await cargarPreguntas();
      }
    } catch (error) {
      console.error(
        'Error de conexión:',
        error
      );
    }
  };

  const handleSeleccionarOpcion = (
    preguntaIndex,
    opcionIndex
  ) => {
    if (resultadoQuiz) {
      return;
    }

    setRespuestasAlumno(
      (anteriores) => ({
        ...anteriores,
        [preguntaIndex]:
          opcionIndex,
      })
    );
  };

  const handleCalificarExamen = async () => {
    if (!quiz) {
      return;
    }

    try {
      const res = await authFetch(
        `${API_BASE}/quizzes/${quiz._id}/calificar`,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
          },
          body: JSON.stringify({
            respuestas:
              respuestasAlumno,
          }),
        }
      );

      const data =
        await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            'No se pudo calificar'
        );
      }

      setResultadoQuiz(data);

      if (data.aprobado) {
        handleMarcarCompletada();
      }
    } catch (error) {
      console.error(
        'Error al calificar:',
        error
      );
    }
  };

  const obtenerEnlaceSeguro = (url) => {
    if (!url) {
      return '';
    }

    if (
      url.includes(
        'youtube.com/watch?v='
      )
    ) {
      return url
        .replace(
          'youtube.com/watch?v=',
          'youtube.com/embed/'
        )
        .split('&')[0];
    }

    if (
      url.includes(
        'youtu.be/'
      )
    ) {
      return url
        .replace(
          'youtu.be/',
          'youtube.com/embed/'
        )
        .split('?')[0];
    }

    return url;
  };

  let totalClasesDelCurso = 0;

  if (
    curso &&
    curso.modulos
  ) {
    totalClasesDelCurso =
      curso.modulos.reduce(
        (total, modulo) =>
          total +
          (
            modulo.clases ||
            []
          ).length,
        0
      );
  }

  const curso100PorcientoTerminado =
    totalClasesDelCurso > 0 &&
    clasesAprobadas.length >=
      totalClasesDelCurso;

  const claseEstaAprobada =
    claseActiva
      ? clasesAprobadas.includes(
          claseActiva.titulo
        )
      : false;

  if (cargando) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-gray-50">
        <p className="font-bold text-gray-600">
          Iniciando entorno de aprendizaje...
        </p>
      </div>
    );
  }

  if (!curso) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-gray-50">
        <p className="font-bold text-gray-700">
          Recurso no disponible.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* SOPORTE WHATSAPP */}
      <a
        href="https://wa.me/5215555555555?text=Hola,%20requiero%20asistencia%20técnica%20con%20la%20plataforma."
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-8 right-8 z-50 flex items-center gap-2.5 rounded-xl border-2 border-green-500 bg-white px-5 py-3 text-lg font-bold text-green-700 shadow-lg transition-all hover:bg-green-50"
      >
        <svg
          className="h-7 w-7 fill-current text-green-500"
          viewBox="0 0 24 24"
        >
          <path d="M12.031 0C5.385 0 0 5.388 0 12.035c0 2.12.553 4.184 1.604 6.008L.511 24l6.113-1.603a11.96 11.96 0 005.407 1.288c6.645 0 12.03-5.388 12.03-12.035C24.062 5.388 18.677 0 12.031 0zm.002 21.684c-1.782 0-3.528-.479-5.06-1.385l-.363-.214-3.765.987.998-3.668-.235-.373A9.972 9.972 0 012.033 12.03c0-5.513 4.488-10.003 10.003-10.003 5.515 0 10.003 4.49 10.003 10.003 0 5.514-4.488 10.003-10.003 10.003zm5.492-7.513c-.302-.15-1.783-.881-2.059-.982-.277-.101-.478-.151-.68.151-.201.302-.782.982-.958 1.183-.176.201-.353.226-.655.075-1.29-.636-2.525-1.527-3.415-2.614-.23-.28-.026-.432.124-.582.136-.135.302-.353.453-.529.151-.176.201-.302.302-.503.101-.201.05-.378-.025-.529-.076-.151-.681-1.642-.932-2.247-.245-.59-.494-.51-.68-.52-.176-.008-.378-.008-.579-.008a1.12 1.12 0 00-.806.378c-.277.302-1.058 1.033-1.058 2.518 0 1.485 1.083 2.92 1.234 3.12.151.201 2.123 3.243 5.141 4.545 1.233.533 2.058.694 2.802.83.655.12 1.547-.114 2.123-.623.579-.508.68-1.18.68-1.558 0-.176-.076-.302-.378-.452z" />
        </svg>

        Recibir ayuda
      </a>

      {/* MODAL CERTIFICADO */}
      {modalCertificado && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/95 p-4">
          <div className="relative max-h-[95vh] w-full max-w-[1100px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl md:p-12">
            <button
              type="button"
              onClick={() =>
                setModalCertificado(
                  false
                )
              }
              className="absolute right-6 top-6 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 font-bold text-gray-800 transition-all hover:bg-gray-200"
              aria-label="Cerrar certificado"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            <Certificado
              nombreAlumno={
                user?.nombre ||
                'Estudiante'
              }
              nombreCurso={
                curso.title
              }
            />
          </div>
        </div>
      )}

      {/* NAVEGACIÓN */}
      <nav className="relative z-20 flex shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900 p-4 text-white shadow-sm">
        <div className="flex items-center gap-5">
          <Link
            to="/"
            className="rounded-md border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-semibold text-gray-300 transition hover:text-white"
          >
            Retornar al catálogo
          </Link>

          <h1 className="hidden border-l border-gray-700 pl-5 text-base font-bold text-blue-100 md:block">
            Entorno Activo:
            <span className="ml-1 text-white">
              {curso.title}
            </span>
          </h1>
        </div>

        <button
          type="button"
          className="rounded-md border border-blue-500 bg-blue-600 px-6 py-2 text-sm font-bold shadow-sm transition hover:bg-blue-700"
        >
          Progreso Académico
        </button>
      </nav>

      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* CONTENIDO PRINCIPAL */}
        <div className="relative z-10 flex flex-1 flex-col overflow-y-auto bg-white shadow-xl">
          {/* VIDEO */}
          <div className="relative flex h-64 w-full shrink-0 items-center justify-center border-b border-gray-200 bg-black lg:h-[60vh]">
            {claseActiva?.video ? (
              <iframe
                key={claseActiva.titulo}
                className="absolute left-0 top-0 h-full w-full"
                src={obtenerEnlaceSeguro(
                  claseActiva.video
                )}
                title="Reproductor multimedia"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex flex-col items-center p-8 text-center text-gray-600">
                <svg
                  className="mb-4 h-16 w-16 opacity-50"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>

                <p className="text-lg font-bold">
                  Material audiovisual en proceso de carga.
                </p>
              </div>
            )}
          </div>

          {/* DESCRIPCIÓN */}
          <div className="shrink-0 border-b border-gray-200 bg-white p-8 lg:p-10">
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-gray-900">
              {claseActiva
                ? claseActiva.titulo
                : curso.title}
            </h2>

            <p className="max-w-4xl text-lg leading-relaxed text-gray-600">
              {curso.description ||
                'Consulta los recursos adjuntos y procede con la evaluación técnica correspondiente.'}
            </p>
          </div>

          {/* QUIZ */}
          {buscandoQuiz ? (
            <div className="flex justify-center border-b border-gray-200 bg-white p-8 lg:p-12">
              <div className="flex items-center gap-3 font-bold text-gray-500">
                Sincronizando bloque con el servidor...
              </div>
            </div>
          ) : quiz ? (
            <div className="border-b border-gray-200 bg-slate-50 p-8 lg:p-10">
              <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-2xl font-bold text-gray-900">
                  Evaluación Técnica
                </h3>

                {resultadoQuiz && (
                  <div
                    className={`rounded-lg px-5 py-2 font-bold text-white shadow-sm ${
                      resultadoQuiz.porcentaje >=
                      80
                        ? 'bg-emerald-600'
                        : 'bg-orange-500'
                    }`}
                  >
                    Resultado:{' '}
                    {
                      resultadoQuiz.porcentaje
                    }
                    % (
                    {
                      resultadoQuiz.correctas
                    }
                    /
                    {
                      resultadoQuiz.total
                    }
                    )
                  </div>
                )}
              </div>

              <div className="space-y-6">
                {quiz.preguntas.map(
                  (
                    pregunta,
                    indexPregunta
                  ) => (
                    <div
                      key={
                        pregunta._id ||
                        indexPregunta
                      }
                      className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm"
                    >
                      <p className="mb-5 text-lg font-bold text-gray-900">
                        {indexPregunta +
                          1}
                        .{' '}
                        {
                          pregunta.preguntaTexto
                        }
                      </p>

                      <div className="space-y-3">
                        {pregunta.opciones.map(
                          (
                            opcion,
                            indexOpcion
                          ) => {
                            let claseBoton =
                              'border-gray-200 text-gray-700 hover:border-blue-300 hover:bg-slate-50';

                            if (
                              respuestasAlumno[
                                indexPregunta
                              ] ===
                              indexOpcion
                            ) {
                              claseBoton =
                                'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600';
                            }

                            if (
                              resultadoQuiz
                            ) {
                              if (
                                indexOpcion ===
                                resultadoQuiz
                                  .correctAnswers?.[
                                  indexPregunta
                                ]
                              ) {
                                claseBoton =
                                  'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold ring-1 ring-emerald-500';
                              } else if (
                                respuestasAlumno[
                                  indexPregunta
                                ] ===
                                  indexOpcion &&
                                indexOpcion !==
                                  resultadoQuiz
                                    .correctAnswers?.[
                                    indexPregunta
                                  ]
                              ) {
                                claseBoton =
                                  'border-red-400 bg-red-50 text-red-700 opacity-70';
                              } else {
                                claseBoton =
                                  'border-gray-100 text-gray-400 bg-gray-50 opacity-50';
                              }
                            }

                            return (
                              <button
                                type="button"
                                key={
                                  indexOpcion
                                }
                                onClick={() =>
                                  handleSeleccionarOpcion(
                                    indexPregunta,
                                    indexOpcion
                                  )
                                }
                                disabled={
                                  resultadoQuiz !==
                                  null
                                }
                                className={`w-full rounded-xl border-2 p-4 text-left font-medium transition-all ${claseBoton}`}
                              >
                                <span className="mr-3 font-bold">
                                  {String.fromCharCode(
                                    65 +
                                      indexOpcion
                                  )}
                                  .
                                </span>

                                {opcion}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>

              {!resultadoQuiz ? (
                <button
                  type="button"
                  onClick={
                    handleCalificarExamen
                  }
                  disabled={
                    Object.keys(
                      respuestasAlumno
                    ).length <
                    quiz.preguntas.length
                  }
                  className={`mt-8 w-full rounded-xl py-4 text-lg font-bold text-white shadow-md transition-all ${
                    Object.keys(
                      respuestasAlumno
                    ).length <
                    quiz.preguntas.length
                      ? 'cursor-not-allowed bg-gray-300'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  Procesar Evaluación
                </button>
              ) : (
                <div className="mt-8">
                  <div
                    className={`flex w-full items-center justify-center gap-3 rounded-xl border p-5 font-bold ${
                      resultadoQuiz.porcentaje >=
                      80
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-orange-200 bg-orange-50 text-orange-800'
                    }`}
                  >
                    {resultadoQuiz.porcentaje >=
                    80
                      ? 'Competencia acreditada exitosamente.'
                      : 'Puntaje insuficiente. Se requiere revisión del material.'}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center border-b border-gray-200 bg-white p-8 lg:p-12">
              {!claseEstaAprobada ? (
                <div className="flex w-full max-w-md items-center justify-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-6 py-5 font-bold text-blue-800 shadow-sm">
                  Acreditando visualización automáticamente...
                </div>
              ) : (
                <div className="flex w-full max-w-md items-center justify-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-6 py-5 font-bold text-emerald-800 shadow-sm">
                  Bloque acreditado exitosamente.
                </div>
              )}

              {(user?.rol === 'admin' ||
                user?.rol ===
                  'maestro') && (
                <button
                  type="button"
                  onClick={
                    handleCrearExamenMagico
                  }
                  className="mt-10 rounded-lg border border-transparent px-4 py-2 text-xs font-medium text-gray-400 transition-colors hover:border-gray-200 hover:text-gray-600"
                >
                  Añadir evaluación de prueba
                </button>
              )}
            </div>
          )}

          {/* FORO */}
          <div className="flex-1 bg-white p-8 lg:p-10">
            <h3 className="mb-8 border-b border-gray-100 pb-4 text-2xl font-bold text-gray-900">
              Foro Académico
            </h3>

            <form
              onSubmit={
                handleEnviarPregunta
              }
              className="mb-10 rounded-xl border border-gray-200 bg-slate-50 p-6"
            >
              <textarea
                value={nuevaPregunta}
                onChange={(e) =>
                  setNuevaPregunta(
                    e.target.value
                  )
                }
                placeholder="Describa su consulta técnica..."
                className="mb-4 h-28 w-full resize-none rounded-lg border border-gray-300 bg-white p-4 text-sm outline-none focus:border-transparent focus:ring-2 focus:ring-blue-600"
                required
              />

              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div className="w-full sm:w-auto">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 transition-colors hover:text-gray-900">
                    <span className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-bold shadow-sm">
                      Adjuntar referencia visual
                    </span>

                    <input
                      type="file"
                      id="file-upload"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setImagenAdjunta(
                          e.target.files?.[0] ||
                            null
                        )
                      }
                      className="hidden"
                    />

                    {imagenAdjunta && (
                      <span className="ml-2 max-w-[150px] truncate text-xs font-bold text-blue-600">
                        {
                          imagenAdjunta.name
                        }
                      </span>
                    )}
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={
                    enviandoPregunta
                  }
                  className={`w-full rounded-lg px-8 py-2.5 font-bold text-white shadow-sm transition-all sm:w-auto ${
                    enviandoPregunta
                      ? 'cursor-not-allowed bg-gray-400'
                      : 'bg-gray-900 hover:bg-gray-800'
                  }`}
                >
                  {enviandoPregunta
                    ? 'Procesando...'
                    : 'Publicar consulta'}
                </button>
              </div>
            </form>

            <div className="space-y-6">
              {preguntas.length ===
              0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
                  <p className="font-medium text-gray-500">
                    El panel de discusión está abierto para sus consultas técnicas.
                  </p>
                </div>
              ) : (
                preguntas.map(
                  (pregunta) => (
                    <div
                      key={
                        pregunta._id
                      }
                      className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                    >
                      <div className="mb-4 flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-gray-100 font-bold text-gray-700">
                          {String(
                            pregunta.nombreAlumno ||
                              '?'
                          ).charAt(
                            0
                          )}
                        </div>

                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {
                              pregunta.nombreAlumno
                            }
                          </p>

                          <p className="mt-0.5 text-xs text-gray-500">
                            {pregunta.fechaCreacion
                              ? new Date(
                                  pregunta.fechaCreacion
                                ).toLocaleDateString(
                                  'es-MX'
                                )
                              : ''}
                          </p>
                        </div>
                      </div>

                      <p className="mb-5 text-sm leading-relaxed text-gray-800">
                        {
                          pregunta.texto
                        }
                      </p>

                      {pregunta.imagenUrl && (
                        <div className="mb-5">
                          <a
                            href={
                              pregunta.imagenUrl
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src={
                                pregunta.imagenUrl
                              }
                              alt="Evidencia adjunta"
                              loading="lazy"
                              className="max-h-64 rounded-lg border border-gray-200 transition-opacity hover:opacity-90"
                            />
                          </a>
                        </div>
                      )}

                      {pregunta.respuestas &&
                        pregunta
                          .respuestas
                          .length >
                          0 && (
                          <div className="mt-4 space-y-4 border-t border-gray-100 pt-5">
                            {pregunta.respuestas.map(
                              (
                                resp,
                                idx
                              ) => (
                                <div
                                  key={
                                    resp._id ||
                                    idx
                                  }
                                  className={`rounded-xl border p-4 text-sm ${
                                    resp.rol ===
                                    'maestro'
                                      ? 'border-blue-100 bg-blue-50'
                                      : 'border-slate-200 bg-slate-50'
                                  }`}
                                >
                                  <div className="mb-2 flex items-center gap-2">
                                    <span className="font-bold text-gray-900">
                                      {
                                        resp.autor
                                      }
                                    </span>

                                    {resp.rol ===
                                      'maestro' && (
                                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                        Docente
                                      </span>
                                    )}
                                  </div>

                                  <p className="leading-relaxed text-gray-700">
                                    {
                                      resp.textoRespuesta
                                    }
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        )}

                      <div className="mt-5 flex gap-3">
                        <input
                          type="text"
                          placeholder="Aporte técnico a la discusión..."
                          value={
                            textosRespuestas[
                              pregunta
                                ._id
                            ] || ''
                          }
                          onChange={(e) =>
                            handleCambioRespuesta(
                              pregunta._id,
                              e.target.value
                            )
                          }
                          className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-600"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            handleEnviarRespuesta(
                              pregunta._id
                            )
                          }
                          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 shadow-sm transition-colors hover:bg-gray-50"
                        >
                          Responder
                        </button>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        </div>

        {/* TEMARIO DERECHO */}
        <div className="relative z-0 flex w-full shrink-0 flex-col overflow-y-auto border-l border-gray-200 bg-slate-50 lg:w-[420px]">
          <div className="sticky top-0 z-10 border-b border-gray-200 bg-white p-8 shadow-sm">
            <div className="mb-5 flex items-center gap-4">
              {curso.partnerLogo ? (
                <img
                  src={
                    curso.partnerLogo
                  }
                  alt={
                    curso.partnerName
                      ? `Logo ${curso.partnerName}`
                      : 'Logo institucional'
                  }
                  loading="lazy"
                  className="h-10 object-contain"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900 text-xl font-bold text-white shadow-sm">
                  {curso.partnerName
                    ? curso.partnerName.charAt(
                        0
                      )
                    : 'G'}
                </div>
              )}

              <div>
                <h3 className="text-lg font-extrabold leading-tight text-gray-900">
                  Estructura Académica
                </h3>

                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-gray-500">
                  {curso.partnerName ||
                    'GOCAC'}
                </p>
              </div>
            </div>

            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-2.5 rounded-full bg-blue-600 transition-all duration-700 ease-out"
                style={{
                  width: `${
                    totalClasesDelCurso >
                    0
                      ? Math.min(
                          100,
                          (clasesAprobadas.length /
                            totalClasesDelCurso) *
                            100
                        )
                      : 0
                  }%`,
                }}
              />
            </div>

            <p className="mt-3 text-right text-xs font-bold text-gray-600">
              Progreso:{' '}
              {
                clasesAprobadas.length
              }{' '}
              /{' '}
              {
                totalClasesDelCurso
              }{' '}
              bloques
            </p>
          </div>

          <div className="flex flex-col pb-10">
            {curso.modulos &&
            curso.modulos.length >
              0 ? (
              curso.modulos.map(
                (
                  modulo,
                  indexModulo
                ) => (
                  <div
                    key={
                      modulo._id ||
                      indexModulo
                    }
                    className="mb-3 border-b border-gray-200 bg-white shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-gray-200 bg-slate-100 p-5 text-sm font-bold text-gray-900">
                      <span>
                        {
                          modulo.titulo
                        }
                      </span>

                      <span className="rounded border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-500">
                        {
                          (
                            modulo.clases ||
                            []
                          ).length
                        }{' '}
                        bloques
                      </span>
                    </div>

                    <div className="divide-y divide-gray-50">
                      {(
                        modulo.clases ||
                        []
                      ).map(
                        (
                          clase,
                          indexClase
                        ) => {
                          const estaAprobada =
                            clasesAprobadas.includes(
                              clase.titulo
                            );

                          const estaActiva =
                            claseActiva?.titulo ===
                            clase.titulo;

                          return (
                            <button
                              type="button"
                              key={
                                clase._id ||
                                indexClase
                              }
                              onClick={() =>
                                setClaseActiva(
                                  clase
                                )
                              }
                              className={`flex w-full items-center justify-between border-l-4 p-5 text-left transition-colors ${
                                estaActiva
                                  ? 'border-blue-600 bg-blue-50'
                                  : 'border-transparent hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex w-4/5 items-center gap-4">
                                {estaAprobada ? (
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                                    ✓
                                  </div>
                                ) : estaActiva ? (
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-200">
                                    <div className="h-2.5 w-2.5 rounded-full bg-blue-700" />
                                  </div>
                                ) : (
                                  <div className="h-6 w-6 shrink-0 rounded-full border-2 border-gray-300" />
                                )}

                                <span
                                  className={`truncate text-sm ${
                                    estaAprobada
                                      ? 'font-medium text-gray-500'
                                      : estaActiva
                                        ? 'font-bold text-blue-900'
                                        : 'font-medium text-gray-700'
                                  }`}
                                >
                                  {
                                    clase.titulo
                                  }
                                </span>
                              </div>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                )
              )
            ) : (
              <div className="p-10 text-center text-gray-500">
                <p className="text-sm font-medium">
                  Temario en desarrollo.
                </p>
              </div>
            )}

            {curso100PorcientoTerminado && (
              <div className="mx-5 mt-8 rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center shadow-2xl">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl shadow-inner">
                  🎓
                </div>

                <h4 className="mb-2 text-xl font-extrabold text-white">
                  Programa Finalizado
                </h4>

                <p className="mb-8 text-sm leading-relaxed text-gray-400">
                  Competencias técnicas acreditadas al 100%.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setModalCertificado(
                      true
                    )
                  }
                  className="w-full rounded-xl bg-blue-600 px-4 py-3.5 font-bold text-white shadow-md transition-all hover:bg-blue-700"
                >
                  Emitir Certificado Oficial
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Classroom;