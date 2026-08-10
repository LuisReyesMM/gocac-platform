import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Hero from '../components/Hero';
import CourseCard from '../components/CourseCard';
import { API_BASE } from '../lib/api';

// ==========================================
// DATOS ESTÁTICOS PARA LA LANDING PAGE
// ==========================================

// 1. Categorías ahora tienen íconos
const categorias = [
  { nombre: 'Negocios', icono: '💼' },
  { nombre: 'Inteligencia artificial', icono: '✨' },
  { nombre: 'Ciencia de Datos', icono: '📈' },
  { nombre: 'Ciencias de la Computación', icono: '💻' },
  { nombre: 'Tecnología de información', icono: '🖥️' },
  { nombre: 'Desarrollo Personal', icono: '🚀' },
  { nombre: 'Cuidado de la salud', icono: '⚕️' },
  { nombre: 'Matemáticas y lógica', icono: '➗' }
];

// 2. Datos para replicar las 3 columnas de "Cursos de Moda"
const columnasCursos = [
  {
    titulo: "Más populares →",
    cursos: [
      { titulo: "Gestión de proyectos de Google", empresa: "Google", logo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", tipo: "Certificado profesional", rating: "4.8", img: "https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=150&q=80" },
      { titulo: "Fundamentos de la administración de proyectos", empresa: "Google", logo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", tipo: "Curso", rating: "4.9", img: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=150&q=80" },
      { titulo: "Python para ciencia de datos, IA y desarrollo", empresa: "IBM", logo: "https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg", tipo: "Curso", rating: "4.6", img: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=150&q=80" }
    ]
  },
  {
    titulo: "Destacado semanal →",
    cursos: [
      { titulo: "Gestión de proyectos de Google", empresa: "Google", logo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", tipo: "Certificado profesional", rating: "4.8", img: "https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=150&q=80" },
      { titulo: "Analista de datos de Microsoft Power BI", empresa: "Microsoft", logo: "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg", tipo: "Certificado profesional", rating: "4.6", img: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=150&q=80" },
      { titulo: "Academia Intuit Contabilidad", empresa: "Intuit", logo: "https://upload.wikimedia.org/wikipedia/commons/3/30/Intuit_Logo.svg", tipo: "Certificado profesional", rating: "4.6", img: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=150&q=80" }
    ]
  },
  {
    titulo: "Conocimientos de IA demandados →",
    cursos: [
      { titulo: "Google IA", empresa: "Google", logo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", tipo: "Certificado profesional", rating: "4.8", img: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=150&q=80" },
      { titulo: "Fundamentos de Prompting para IA", empresa: "Google", logo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", tipo: "Especialización", rating: "4.8", img: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=150&q=80" },
      { titulo: "Fundamentos de IA de Google", empresa: "Google", logo: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg", tipo: "Especialización", rating: "4.8", img: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80" }
    ]
  }
];

// 3. Datos para el banner de Novedades
const cursosNovedades = [
  { titulo: "Google IA", empresa: "Google", tipo: "Certificado profesional", rating: "4.8", img: "https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=400&q=80" },
  { titulo: "Ingeniería de IA generativa", empresa: "Microsoft", tipo: "Certificado profesional", rating: "4.6", img: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80" },
  { titulo: "AI SEO & GEO: Aumente la visibilidad", empresa: "Coursera", tipo: "Certificado profesional", rating: "4.7", img: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=400&q=80" },
  { titulo: "Gestión de personal de Google", empresa: "Google", tipo: "Especialización", rating: "4.8", img: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=400&q=80" }
];

/*
const empresas = [
  { nombre: 'Volkswagen', url: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Volkswagen_Logo_till_1995.svg' },
  { nombre: 'Samsung', url: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Samsung_Logo.svg' },
  { nombre: 'Cisco', url: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Cisco_logo_blue_2016.svg' },
  { nombre: 'Vimeo', url: 'https://upload.wikimedia.org/wikipedia/commons/9/9c/Vimeo_Logo.svg' },
  { nombre: 'P&G', url: 'https://upload.wikimedia.org/wikipedia/commons/8/85/Procter_%26_Gamble_logo.svg' }
];
*/
const carreras = [
  { titulo: 'Analista de datos', descripcion: 'Recopila e interpreta datos para la toma de decisiones.', salario: '$173,118 MXN', vacantes: '10,683', color: 'bg-orange-100/50', emoji: '📊' },
  { titulo: 'Ingeniero de IA', descripcion: 'Construye y optimiza modelos de inteligencia artificial.', salario: '$250,000 MXN', vacantes: '5,020', color: 'bg-yellow-100/50', emoji: '🤖' },
  { titulo: 'Analista de ciberseguridad', descripcion: 'Supervisa redes para protegerlas de amenazas complejas.', salario: '$167,596 MXN', vacantes: '2,705', color: 'bg-blue-100/50', emoji: '🛡️' },
  { titulo: 'Especialista en marketing', descripcion: 'Gestiona campañas digitales y optimiza SEO global.', salario: '$153,239 MXN', vacantes: '9,008', color: 'bg-purple-100/50', emoji: '📱' }
];

const testimoniosRaw = [
  { nombre: 'Sarah W.', inicial: 'S', texto: '"La reputación de los contenidos de alta calidad de GOCAC me permitieron sumergirme en el análisis de datos."' },
  { nombre: 'Noeris B.', inicial: 'N', texto: '"GOCAC me devolvió la confianza y me enseñó que podía soñar a lo grande."' },
  { nombre: 'Abdullahi M.', inicial: 'A', texto: '"Ahora me siento más preparado para asumir funciones de liderazgo."' }
];

const faqs = [
  '¿Están acreditados los certificados de GOCAC?',
  '¿Merece la pena un certificado profesional?',
  '¿Ofrece GOCAC cursos gratuitos en línea?'
];

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================
const Home = () => {
  const [cursos, setCursos] = useState([]);
  const location = useLocation();

  // INTELIGENCIA DEL CARRUSEL DE TESTIMONIOS
  const [indiceTestimonio, setIndiceTestimonio] = useState(0);
  const totalTestimonios = testimoniosRaw.length;
  const testimoniosVisiblesNum = 3; 

  const siguienteTestimonio = () => setIndiceTestimonio((prev) => (prev + 1) % totalTestimonios);
  const anteriorTestimonio = () => setIndiceTestimonio((prev) => (prev - 1 + totalTestimonios) % totalTestimonios);

  const testimoniosAMostrar = Array.from({ length: testimoniosVisiblesNum }).map((_, i) => {
    return testimoniosRaw[(indiceTestimonio + i) % totalTestimonios];
  });

  useEffect(() => {
    fetch(`${API_BASE}/cursos`)
      .then(respuesta => respuesta.json())
      .then(datosReales => setCursos(datosReales))
      .catch(error => console.error("Error al cargar los cursos:", error));
  }, []);

  const queryParams = new URLSearchParams(location.search);
  const searchQuery = queryParams.get('search') || '';

  const queryNormalizada = searchQuery
  .trim()
  .toLowerCase();

const cursosFiltrados = cursos.filter((curso) => {
  const titulo = String(
    curso.title || ''
  ).toLowerCase();

  const partner = String(
    curso.partnerName || ''
  ).toLowerCase();

  return (
    titulo.includes(queryNormalizada) ||
    partner.includes(queryNormalizada)
  );
});

  return (
    <>
      <Hero />
      
      {searchQuery ? (
        <div className="px-4 sm:px-6 lg:px-8 mb-20 min-h-[50vh]">
          <div className="max-w-7xl mx-auto mt-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 border-b pb-4">
              Resultados para "{searchQuery}"
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {cursosFiltrados.length > 0 ? (
                cursosFiltrados.map((curso) => <CourseCard key={curso._id} course={curso} />)
              ) : (
                <div className="col-span-full text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
                  <p className="text-gray-500 text-lg">No se encontraron cursos que coincidan con tu búsqueda.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        
        <div className="flex flex-col pt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-16 mb-24">
            
            {/* 👇 EL NUEVO DISEÑO DE "CURSOS DE MODA" (REPLICA EXACTA) 👇 */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 tracking-tight mb-6">Cursos de moda</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {columnasCursos.map((columna, idx) => (
                  <div key={idx} className="bg-[#eef2f6] rounded-2xl p-6 shadow-inner border border-blue-50/50">
                    <h3 className="font-bold text-gray-900 mb-4 hover:underline cursor-pointer flex items-center gap-1 text-lg">
                      {columna.titulo}
                    </h3>
                    <div className="space-y-4">
                      {columna.cursos.map((curso, cIdx) => (
                         <div key={cIdx} className="bg-white p-3 rounded-xl flex gap-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-transparent hover:border-gray-200">
                           <img src={curso.img} alt={curso.titulo} className="w-16 h-16 rounded-lg object-cover border border-gray-100" />
                           <div className="flex-1 flex flex-col justify-center">
                             <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                               <img src={curso.logo} alt={curso.empresa} className="w-3.5 h-3.5 object-contain" /> {curso.empresa}
                             </div>
                             <h4 className="font-bold text-sm leading-tight text-gray-900">{curso.titulo}</h4>
                             <div className="flex items-center gap-2 text-xs text-gray-500 mt-1.5">
                               <span>{curso.tipo}</span>
                               <span className="flex items-center text-yellow-500 font-bold">★ <span className="text-gray-500 font-normal ml-0.5">{curso.rating}</span></span>
                             </div>
                           </div>
                         </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
            {/* 👆 FIN DEL REDISEÑO "CURSOS DE MODA" 👆 */}

            {/* 👇 NUEVO DISEÑO "EXPLORAR CATEGORÍAS" CON ÍCONOS 👇 */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-6 tracking-tight">Explorar categorías</h2>
              <div className="flex flex-wrap gap-3">
                {categorias.map((cat, idx) => (
                  <Link 
                    key={idx} 
                    to={`/?search=${cat.nombre}`} 
                    className="flex items-center gap-2 bg-white border border-gray-300 rounded-full px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:shadow-sm transition-all duration-300"
                  >
                    <span className="text-lg">{cat.icono}</span> {cat.nombre}
                  </Link>
                ))}
              </div>
            </section>
            {/* 👆 FIN CATEGORÍAS 👆 */}

            {/* 👇 NUEVO BANNER "NOVEDADES" DESLIZABLE 👇 */}
            <section className="bg-gradient-to-r from-blue-600 via-blue-500 to-emerald-400 rounded-3xl relative overflow-hidden shadow-xl">
              <div className="flex flex-col lg:flex-row gap-8 p-10 relative z-10">
                <div className="lg:w-1/4 text-white flex flex-col justify-center shrink-0">
                  <h2 className="text-3xl font-bold mb-6">Novedades</h2>
                  <button className="bg-white text-blue-600 font-bold px-6 py-3 rounded-lg w-max flex items-center gap-2 hover:bg-gray-50 transition-colors shadow-md">
                    Explorar cursos <span className="text-lg">→</span>
                  </button>
                </div>
                
                {/* Contenedor con scroll horizontal */}
                <div className="lg:w-3/4 flex gap-6 overflow-x-auto pb-4 pt-2 px-2 scrollbar-hide snap-x">
                   {cursosNovedades.map((curso, idx) => (
                     <div key={idx} className="bg-white rounded-xl overflow-hidden min-w-[280px] w-[280px] shrink-0 shadow-lg snap-start hover:-translate-y-1 transition-transform cursor-pointer">
                       <div className="h-32 bg-gray-200 relative">
                         <img src={curso.img} className="w-full h-full object-cover" alt={curso.titulo} />
                         <div className="absolute top-2 left-2 bg-white rounded-sm p-1 shadow-sm">
                           <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg" className="w-5 h-5 object-contain" />
                         </div>
                       </div>
                       <div className="p-5">
                         <div className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                           <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg" className="w-3 h-3" /> {curso.empresa}
                         </div>
                         <h3 className="font-bold text-gray-900 mb-6 h-12">{curso.titulo}</h3>
                         <div className="text-xs text-gray-500 space-y-1">
                           <p>{curso.tipo}</p>
                           <p className="font-bold flex items-center gap-1 text-gray-700">
                             <span className="text-yellow-500">★</span> {curso.rating}
                           </p>
                         </div>
                       </div>
                     </div>
                   ))}
                </div>
              </div>
            </section>
            {/* 👆 FIN NOVEDADES 👆 */}

            {/* 3. EXPLORAR CARRERAS */}
            <section>
              <div className="flex items-center gap-4 mb-8">
                <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Explorar carreras</h2>
                <span className="text-blue-600 font-bold hover:underline cursor-pointer text-sm mt-2">Explorar todo →</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {carreras.map((carrera, idx) => (
                  <div key={idx} className="bg-white border border-gray-100 rounded-2xl overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col group shadow-sm">
                    <div className={`h-36 ${carrera.color} flex items-center justify-center relative`}>
                      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white to-transparent"></div>
                      <span className="text-6xl relative z-10 group-hover:scale-110 transition-transform duration-500">{carrera.emoji}</span>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="font-bold text-xl text-gray-900 mb-3">{carrera.titulo}</h3>
                      <p className="text-sm text-gray-500 mb-6 flex-1 leading-relaxed">{carrera.descripcion}</p>
                      
                      <div className="border-t border-gray-100 pt-5 space-y-1">
                        <p className="text-sm font-bold text-gray-900">{carrera.salario} <span className="font-normal text-gray-500 text-xs">mediana</span></p>
                        <p className="text-sm font-bold text-gray-900">{carrera.vacantes} <span className="font-normal text-gray-500 text-xs">vacantes</span></p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* BLOQUE DE CONFIANZA */}
          <div className="bg-gray-50 py-24 border-y border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-24">
              
              <section className="relative">
                <h2 className="text-4xl font-extrabold text-gray-900 mb-12 text-center tracking-tighter">
                  Por qué la gente elige GOCAC
                </h2>
                
                <div className="relative px-8">
                  <button onClick={anteriorTestimonio} className="absolute -left-6 top-1/2 -translate-y-1/2 z-20 bg-white p-3 rounded-full shadow-lg border border-gray-200 text-blue-600 hover:bg-gray-50 hover:scale-110 transition-all duration-300 hidden md:flex">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {testimoniosAMostrar.map((testimonio, idx) => (
                      <div key={`${indiceTestimonio}-${idx}`} className="bg-white border border-gray-100 p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 relative">
                        <div className="absolute text-blue-100 text-7xl top-4 right-6 font-serif opacity-70">"</div>
                        <div className="flex items-center gap-4 mb-6 relative z-10">
                          <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 rounded-full flex items-center justify-center text-xl font-bold shadow-inner border border-blue-200/50">
                            {testimonio.inicial}
                          </div>
                          <h4 className="font-bold text-gray-900 text-lg">{testimonio.nombre}</h4>
                        </div>
                        <p className="text-gray-600 leading-relaxed relative z-10 text-sm italic">{testimonio.texto}</p>
                      </div>
                    ))}
                  </div>

                  <button onClick={siguienteTestimonio} className="absolute -right-6 top-1/2 -translate-y-1/2 z-20 bg-white p-3 rounded-full shadow-lg border border-gray-200 text-blue-600 hover:bg-gray-50 hover:scale-110 transition-all duration-300 hidden md:flex">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </section>

            </div>
          </div>

          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-24">
            <section>
              <h2 className="text-3xl font-bold text-gray-900 mb-8 tracking-tight">Preguntas frecuentes</h2>
              <div className="border border-gray-200 rounded-2xl bg-white shadow-sm overflow-hidden">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="border-b border-gray-200 py-6 flex justify-between items-center cursor-pointer hover:bg-gray-50 px-8 transition-colors group">
                    <h3 className="font-bold text-gray-700 text-lg group-hover:text-blue-700 transition-colors">{faq}</h3>
                    <span className="text-gray-400 font-bold text-2xl group-hover:text-blue-600 transition-colors">+</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

        </div>
      )}
    </>
  );
};

export default Home;
