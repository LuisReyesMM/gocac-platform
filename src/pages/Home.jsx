import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import Hero from '../components/Hero';
import CourseCard from '../components/CourseCard';
import { API_BASE } from '../lib/api';

// ==========================================
// DATOS ESTÁTICOS PARA LA LANDING PAGE
// ==========================================

const categorias = [
  { nombre: 'Negocios', icono: '💼' },
  { nombre: 'Inteligencia artificial', icono: '✨' },
  { nombre: 'Ciencia de Datos', icono: '📈' },
  { nombre: 'Ciencias de la Computación', icono: '💻' },
  { nombre: 'Tecnología de información', icono: '🖥️' },
  { nombre: 'Desarrollo Personal', icono: '🚀' },
  { nombre: 'Cuidado de la salud', icono: '⚕️' },
  { nombre: 'Matemáticas y lógica', icono: '➗' },
];

const columnasCursos = [
  {
    titulo: 'Más populares →',
    cursos: [
      {
        titulo: 'Gestión de proyectos de Google',
        empresa: 'Google',
        logo: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg',
        tipo: 'Certificado profesional',
        rating: '4.8',
        img: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=150&q=80',
      },
      {
        titulo: 'Fundamentos de la administración de proyectos',
        empresa: 'Google',
        logo: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg',
        tipo: 'Curso',
        rating: '4.9',
        img: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=150&q=80',
      },
      {
        titulo: 'Python para ciencia de datos, IA y desarrollo',
        empresa: 'IBM',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
        tipo: 'Curso',
        rating: '4.6',
        img: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
  {
    titulo: 'Destacado semanal →',
    cursos: [
      {
        titulo: 'Gestión de proyectos de Google',
        empresa: 'Google',
        logo: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg',
        tipo: 'Certificado profesional',
        rating: '4.8',
        img: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=150&q=80',
      },
      {
        titulo: 'Analista de datos de Microsoft Power BI',
        empresa: 'Microsoft',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
        tipo: 'Certificado profesional',
        rating: '4.6',
        img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=150&q=80',
      },
      {
        titulo: 'Academia Intuit Contabilidad',
        empresa: 'Intuit',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/3/30/Intuit_Logo.svg',
        tipo: 'Certificado profesional',
        rating: '4.6',
        img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
  {
    titulo: 'Conocimientos de IA demandados →',
    cursos: [
      {
        titulo: 'Google IA',
        empresa: 'Google',
        logo: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg',
        tipo: 'Certificado profesional',
        rating: '4.8',
        img: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=150&q=80',
      },
      {
        titulo: 'Fundamentos de Prompting para IA',
        empresa: 'Google',
        logo: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg',
        tipo: 'Especialización',
        rating: '4.8',
        img: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=150&q=80',
      },
      {
        titulo: 'Fundamentos de IA de Google',
        empresa: 'Google',
        logo: 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg',
        tipo: 'Especialización',
        rating: '4.8',
        img: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80',
      },
    ],
  },
];

const cursosNovedades = [
  {
    titulo: 'Google IA',
    empresa: 'Google',
    tipo: 'Certificado profesional',
    rating: '4.8',
    img: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=400&q=80',
  },
  {
    titulo: 'Ingeniería de IA generativa',
    empresa: 'Microsoft',
    tipo: 'Certificado profesional',
    rating: '4.6',
    img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80',
  },
  {
    titulo: 'AI SEO & GEO: Aumente la visibilidad',
    empresa: 'Coursera',
    tipo: 'Certificado profesional',
    rating: '4.7',
    img: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=400&q=80',
  },
  {
    titulo: 'Gestión de personal de Google',
    empresa: 'Google',
    tipo: 'Especialización',
    rating: '4.8',
    img: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=400&q=80',
  },
];

const carreras = [
  {
    titulo: 'Analista de datos',
    descripcion:
      'Recopila e interpreta datos para la toma de decisiones.',
    salario: '$173,118 MXN',
    vacantes: '10,683',
    color: 'bg-orange-100/50',
    emoji: '📊',
  },
  {
    titulo: 'Ingeniero de IA',
    descripcion:
      'Construye y optimiza modelos de inteligencia artificial.',
    salario: '$250,000 MXN',
    vacantes: '5,020',
    color: 'bg-yellow-100/50',
    emoji: '🤖',
  },
  {
    titulo: 'Analista de ciberseguridad',
    descripcion:
      'Supervisa redes para protegerlas de amenazas complejas.',
    salario: '$167,596 MXN',
    vacantes: '2,705',
    color: 'bg-blue-100/50',
    emoji: '🛡️',
  },
  {
    titulo: 'Especialista en marketing',
    descripcion:
      'Gestiona campañas digitales y optimiza SEO global.',
    salario: '$153,239 MXN',
    vacantes: '9,008',
    color: 'bg-purple-100/50',
    emoji: '📱',
  },
];

const testimoniosRaw = [
  {
    nombre: 'Sarah W.',
    inicial: 'S',
    texto:
      '"La reputación de los contenidos de alta calidad de GOCAC me permitieron sumergirme en el análisis de datos."',
  },
  {
    nombre: 'Noeris B.',
    inicial: 'N',
    texto:
      '"GOCAC me devolvió la confianza y me enseñó que podía soñar a lo grande."',
  },
  {
    nombre: 'Abdullahi M.',
    inicial: 'A',
    texto:
      '"Ahora me siento más preparado para asumir funciones de liderazgo."',
  },
];

const faqs = [
  '¿Están acreditados los certificados de GOCAC?',
  '¿Merece la pena un certificado profesional?',
  '¿Ofrece GOCAC cursos gratuitos en línea?',
];

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

const Home = () => {
  const [cursos, setCursos] = useState([]);
  const location = useLocation();

  const [indiceTestimonio, setIndiceTestimonio] = useState(0);

  const totalTestimonios = testimoniosRaw.length;
  const testimoniosVisiblesNum = 3;

  const siguienteTestimonio = () => {
    setIndiceTestimonio(
      (prev) => (prev + 1) % totalTestimonios
    );
  };

  const anteriorTestimonio = () => {
    setIndiceTestimonio(
      (prev) =>
        (prev - 1 + totalTestimonios) %
        totalTestimonios
    );
  };

  const testimoniosAMostrar = Array.from({
    length: testimoniosVisiblesNum,
  }).map((_, i) => {
    return testimoniosRaw[
      (indiceTestimonio + i) % totalTestimonios
    ];
  });

  useEffect(() => {
    let activo = true;

    const cargarCursos = async () => {
      try {
        const respuesta = await fetch(
          `${API_BASE}/cursos`
        );

        if (!respuesta.ok) {
          throw new Error(
            'No se pudieron cargar los cursos'
          );
        }

        const datosReales =
          await respuesta.json();

        if (activo) {
          setCursos(
            Array.isArray(datosReales)
              ? datosReales
              : []
          );
        }
      } catch (error) {
        console.error(
          'Error al cargar los cursos:',
          error
        );

        if (activo) {
          setCursos([]);
        }
      }
    };

    cargarCursos();

    return () => {
      activo = false;
    };
  }, []);

  const queryParams =
    new URLSearchParams(
      location.search
    );

  const searchQuery =
    queryParams.get('search') || '';

  const queryNormalizada =
    searchQuery
      .trim()
      .toLowerCase();

  const cursosFiltrados =
    cursos.filter((curso) => {
      const titulo = String(
        curso.title || ''
      ).toLowerCase();

      const partner = String(
        curso.partnerName || ''
      ).toLowerCase();

      return (
        titulo.includes(
          queryNormalizada
        ) ||
        partner.includes(
          queryNormalizada
        )
      );
    });

  return (
    <>
      <Hero />

      {searchQuery ? (
        <div className="mb-20 min-h-[50vh] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mt-12 max-w-7xl">
            <h2 className="mb-8 border-b pb-4 text-3xl font-bold text-gray-900">
              Resultados para "
              {searchQuery}"
            </h2>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {cursosFiltrados.length >
              0 ? (
                cursosFiltrados.map(
                  (curso) => (
                    <CourseCard
                      key={curso._id}
                      course={curso}
                    />
                  )
                )
              ) : (
                <div className="col-span-full rounded-2xl border border-gray-100 bg-gray-50 py-16 text-center">
                  <p className="text-lg text-gray-500">
                    No se encontraron cursos que coincidan con tu búsqueda.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col pt-16">
          <div className="mx-auto mb-24 w-full max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
            {/* CURSOS DE MODA */}
            <section>
              <h2 className="mb-6 text-2xl font-bold tracking-tight text-gray-900">
                Cursos de moda
              </h2>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {columnasCursos.map(
                  (columna) => (
                    <div
                      key={columna.titulo}
                      className="rounded-2xl border border-blue-50/50 bg-[#eef2f6] p-6 shadow-inner"
                    >
                      <h3 className="mb-4 flex cursor-pointer items-center gap-1 text-lg font-bold text-gray-900 hover:underline">
                        {columna.titulo}
                      </h3>

                      <div className="space-y-4">
                        {columna.cursos.map(
                          (curso) => (
                            <div
                              key={`${columna.titulo}-${curso.titulo}`}
                              className="flex cursor-pointer gap-4 rounded-xl border border-transparent bg-white p-3 shadow-sm transition-shadow hover:border-gray-200 hover:shadow-md"
                            >
                              <img
                                src={
                                  curso.img
                                }
                                alt={
                                  curso.titulo
                                }
                                width="64"
                                height="64"
                                loading="lazy"
                                decoding="async"
                                className="h-16 w-16 rounded-lg border border-gray-100 object-cover"
                              />

                              <div className="flex flex-1 flex-col justify-center">
                                <div className="mb-1 flex items-center gap-1.5 text-xs text-gray-500">
                                  <img
                                    src={
                                      curso.logo
                                    }
                                    alt={
                                      curso.empresa
                                    }
                                    width="14"
                                    height="14"
                                    loading="lazy"
                                    decoding="async"
                                    className="h-3.5 w-3.5 object-contain"
                                  />

                                  {
                                    curso.empresa
                                  }
                                </div>

                                <h4 className="text-sm font-bold leading-tight text-gray-900">
                                  {
                                    curso.titulo
                                  }
                                </h4>

                                <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
                                  <span>
                                    {
                                      curso.tipo
                                    }
                                  </span>

                                  <span className="flex items-center font-bold text-yellow-500">
                                    ★
                                    <span className="ml-0.5 font-normal text-gray-500">
                                      {
                                        curso.rating
                                      }
                                    </span>
                                  </span>
                                </div>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>
            </section>

            {/* EXPLORAR CATEGORÍAS */}
            <section>
              <h2 className="mb-6 text-2xl font-bold tracking-tight text-gray-900">
                Explorar categorías
              </h2>

              <div className="flex flex-wrap gap-3">
                {categorias.map(
                  (cat) => (
                    <Link
                      key={
                        cat.nombre
                      }
                      to={`/?search=${encodeURIComponent(
                        cat.nombre
                      )}`}
                      className="flex items-center gap-2 rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-all duration-300 hover:bg-gray-50 hover:shadow-sm"
                    >
                      <span className="text-lg">
                        {
                          cat.icono
                        }
                      </span>

                      {
                        cat.nombre
                      }
                    </Link>
                  )
                )}
              </div>
            </section>

            {/* NOVEDADES */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-blue-500 to-emerald-400 shadow-xl">
              <div className="relative z-10 flex flex-col gap-8 p-10 lg:flex-row">
                <div className="flex shrink-0 flex-col justify-center text-white lg:w-1/4">
                  <h2 className="mb-6 text-3xl font-bold">
                    Novedades
                  </h2>

                  <button
                    type="button"
                    className="flex w-max items-center gap-2 rounded-lg bg-white px-6 py-3 font-bold text-blue-600 shadow-md transition-colors hover:bg-gray-50"
                  >
                    Explorar cursos
                    <span className="text-lg">
                      →
                    </span>
                  </button>
                </div>

                <div className="flex gap-6 overflow-x-auto px-2 pb-4 pt-2 lg:w-3/4">
                  {cursosNovedades.map(
                    (curso) => (
                      <div
                        key={
                          curso.titulo
                        }
                        className="w-[280px] min-w-[280px] shrink-0 cursor-pointer snap-start overflow-hidden rounded-xl bg-white shadow-lg transition-transform hover:-translate-y-1"
                      >
                        <div className="relative h-32 bg-gray-200">
                          <img
                            src={
                              curso.img
                            }
                            alt={
                              curso.titulo
                            }
                            width="400"
                            height="256"
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />

                          <div className="absolute left-2 top-2 rounded-sm bg-white p-1 shadow-sm">
                            <img
                              src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg"
                              alt="Google"
                              width="20"
                              height="20"
                              loading="lazy"
                              decoding="async"
                              className="h-5 w-5 object-contain"
                            />
                          </div>
                        </div>

                        <div className="p-5">
                          <div className="mb-1 flex items-center gap-1 text-xs text-gray-500">
                            <img
                              src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg"
                              alt="Google"
                              width="12"
                              height="12"
                              loading="lazy"
                              decoding="async"
                              className="h-3 w-3 object-contain"
                            />

                            {
                              curso.empresa
                            }
                          </div>

                          <h3 className="mb-6 h-12 font-bold text-gray-900">
                            {
                              curso.titulo
                            }
                          </h3>

                          <div className="space-y-1 text-xs text-gray-500">
                            <p>
                              {
                                curso.tipo
                              }
                            </p>

                            <p className="flex items-center gap-1 font-bold text-gray-700">
                              <span className="text-yellow-500">
                                ★
                              </span>

                              {
                                curso.rating
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </section>

            {/* EXPLORAR CARRERAS */}
            <section>
              <div className="mb-8 flex items-center gap-4">
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                  Explorar carreras
                </h2>

                <span className="mt-2 cursor-pointer text-sm font-bold text-blue-600 hover:underline">
                  Explorar todo →
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                {carreras.map(
                  (carrera) => (
                    <div
                      key={
                        carrera.titulo
                      }
                      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl"
                    >
                      <div
                        className={`relative flex h-36 items-center justify-center ${carrera.color}`}
                      >
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white to-transparent opacity-30" />

                        <span className="relative z-10 text-6xl transition-transform duration-500 group-hover:scale-110">
                          {
                            carrera.emoji
                          }
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <h3 className="mb-3 text-xl font-bold text-gray-900">
                          {
                            carrera.titulo
                          }
                        </h3>

                        <p className="mb-6 flex-1 text-sm leading-relaxed text-gray-500">
                          {
                            carrera.descripcion
                          }
                        </p>

                        <div className="space-y-1 border-t border-gray-100 pt-5">
                          <p className="text-sm font-bold text-gray-900">
                            {
                              carrera.salario
                            }{' '}
                            <span className="text-xs font-normal text-gray-500">
                              mediana
                            </span>
                          </p>

                          <p className="text-sm font-bold text-gray-900">
                            {
                              carrera.vacantes
                            }{' '}
                            <span className="text-xs font-normal text-gray-500">
                              vacantes
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </section>
          </div>

          {/* BLOQUE DE CONFIANZA */}
          <div className="border-y border-gray-200 bg-gray-50 py-24">
            <div className="mx-auto w-full max-w-7xl space-y-24 px-4 sm:px-6 lg:px-8">
              <section className="relative">
                <h2 className="mb-12 text-center text-4xl font-extrabold tracking-tighter text-gray-900">
                  Por qué la gente elige GOCAC
                </h2>

                <div className="relative px-8">
                  <button
                    type="button"
                    onClick={
                      anteriorTestimonio
                    }
                    aria-label="Testimonio anterior"
                    className="absolute -left-6 top-1/2 z-20 hidden -translate-y-1/2 rounded-full border border-gray-200 bg-white p-3 text-blue-600 shadow-lg transition-all duration-300 hover:scale-110 hover:bg-gray-50 md:flex"
                  >
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>

                  <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                    {testimoniosAMostrar.map(
                      (
                        testimonio,
                        idx
                      ) => (
                        <div
                          key={`${indiceTestimonio}-${idx}`}
                          className="relative rounded-2xl border border-gray-100 bg-white p-8 shadow-sm transition-all duration-300 hover:shadow-xl"
                        >
                          <div className="absolute right-6 top-4 font-serif text-7xl text-blue-100 opacity-70">
                            "
                          </div>

                          <div className="relative z-10 mb-6 flex items-center gap-4">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-blue-200/50 bg-gradient-to-br from-blue-100 to-indigo-100 text-xl font-bold text-blue-700 shadow-inner">
                              {
                                testimonio.inicial
                              }
                            </div>

                            <h4 className="text-lg font-bold text-gray-900">
                              {
                                testimonio.nombre
                              }
                            </h4>
                          </div>

                          <p className="relative z-10 text-sm italic leading-relaxed text-gray-600">
                            {
                              testimonio.texto
                            }
                          </p>
                        </div>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={
                      siguienteTestimonio
                    }
                    aria-label="Siguiente testimonio"
                    className="absolute -right-6 top-1/2 z-20 hidden -translate-y-1/2 rounded-full border border-gray-200 bg-white p-3 text-blue-600 shadow-lg transition-all duration-300 hover:scale-110 hover:bg-gray-50 md:flex"
                  >
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </section>
            </div>
          </div>

          {/* FAQ */}
          <div className="mx-auto w-full max-w-4xl px-4 py-24 sm:px-6 lg:px-8">
            <section>
              <h2 className="mb-8 text-3xl font-bold tracking-tight text-gray-900">
                Preguntas frecuentes
              </h2>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {faqs.map(
                  (faq) => (
                    <div
                      key={faq}
                      className="group flex cursor-pointer items-center justify-between border-b border-gray-200 px-8 py-6 transition-colors hover:bg-gray-50 last:border-b-0"
                    >
                      <h3 className="text-lg font-bold text-gray-700 transition-colors group-hover:text-blue-700">
                        {faq}
                      </h3>

                      <span className="text-2xl font-bold text-gray-400 transition-colors group-hover:text-blue-600">
                        +
                      </span>
                    </div>
                  )
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
};

export default Home;