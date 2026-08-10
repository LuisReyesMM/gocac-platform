import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Certificado from '../components/Certificado';
import { API_BASE, authHeaders } from '../lib/api';

const Classroom = () => {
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
  
  // 👇 NUEVO ESTADO: Para saber si estamos buscando un examen en la base de datos
  const [buscandoQuiz, setBuscandoQuiz] = useState(false);

  const [clasesAprobadas, setClasesAprobadas] = useState([]);
  const [modalCertificado, setModalCertificado] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/cursos/${id}/contenido`, { headers: authHeaders() })
      .then(respuesta => respuesta.json())
      .then(datos => {
        setCurso(datos);
        if (datos.modulos && datos.modulos.length > 0) {
          setClaseActiva(datos.modulos[0].clases[0]);
        }
        setCargando(false);
      })
      .catch(error => {
        console.error("Error al cargar la clase:", error);
        setCargando(false);
      });

    cargarPreguntas();
    
    const aprobadasGuardadas = JSON.parse(localStorage.getItem(`aprobadas_${id}`)) || [];
    setClasesAprobadas(aprobadasGuardadas);
  }, [id]);

  useEffect(() => {
    if (curso && claseActiva) {
      setQuiz(null); 
      setResultadoQuiz(null); 
      setRespuestasAlumno({}); 
      setBuscandoQuiz(true); // Encendemos el indicador de búsqueda

      fetch(`${API_BASE}/quizzes/${curso._id}/${encodeURIComponent(claseActiva.titulo)}`, { headers: authHeaders() })
        .then(res => {
          if (res.ok) return res.json();
          return null; 
        })
        .then(data => {
          if (data && !data.message) {
            setQuiz(data);
          }
        })
        .catch(error => console.error("Error al buscar el examen:", error))
        .finally(() => setBuscandoQuiz(false)); // Apagamos el indicador al terminar
    }
  }, [curso, claseActiva]);

  // 👇 NUEVO MOTOR DE AUTO-COMPLETADO 👇
  useEffect(() => {
    let timer;
    // Si hay una clase activa, NO está en la lista de aprobadas, ya terminamos de buscar en la BD, y confirmamos que NO hay examen...
    if (claseActiva && !clasesAprobadas.includes(claseActiva.titulo) && !buscandoQuiz && quiz === null) {
      // Programamos la acreditación automática a los 4 segundos de haber entrado al video
      timer = setTimeout(() => {
        handleMarcarCompletada();
      }, 4000); 
    }
    // Si el usuario cambia de clase rápido, limpiamos el cronómetro para que no se auto-complete la anterior por error
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claseActiva, buscandoQuiz, quiz, clasesAprobadas]);


  const handleCrearExamenMagico = async () => {
    try {
      const res = await fetch(`${API_BASE}/quizzes`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          cursoId: curso._id,
          claseTitulo: claseActiva.titulo,
          preguntas: [
            {
              preguntaTexto: `Pregunta de prueba técnica para: ${claseActiva.titulo}. Seleccione la opción correcta:`,
              opciones: ["Opción A", "Opción B (Correcta)", "Opción C", "Opción D"],
              respuestaCorrectaIndex: 1
            }
          ]
        })
      });
      if (res.ok) {
        window.location.reload();
      }
    } catch (error) {
      console.error("Error de conexión:", error);
    }
  };

  const cargarPreguntas = async () => {
    try {
      const res = await fetch(`${API_BASE}/preguntas/curso/${id}`, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setPreguntas(data);
      }
    } catch (error) {
      console.error("Error al cargar consultas:", error);
    }
  };

  const handleEnviarPregunta = async (e) => {
    e.preventDefault();
    if (!nuevaPregunta.trim()) return;
    setEnviandoPregunta(true);

    const formData = new FormData();
    formData.append('cursoId', curso._id);
    const nombreReal = localStorage.getItem('nombreUsuario') || 'Estudiante'; 
    formData.append('nombreAlumno', nombreReal);
    formData.append('texto', nuevaPregunta);
    if (imagenAdjunta) formData.append('imagen', imagenAdjunta);

    try {
      const res = await fetch(`${API_BASE}/preguntas`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData
      });
      if (res.ok) {
        setNuevaPregunta('');
        setImagenAdjunta(null);
        document.getElementById('file-upload').value = '';
        cargarPreguntas();
      }
    } catch (error) {
      console.error("Error en el envío:", error);
    } finally {
      setEnviandoPregunta(false);
    }
  };

  const handleCambioRespuesta = (preguntaId, texto) => {
    setTextosRespuestas({ ...textosRespuestas, [preguntaId]: texto });
  };

  const handleEnviarRespuesta = async (preguntaId) => {
    const texto = textosRespuestas[preguntaId];
    if (!texto || !texto.trim()) return;
    const nombreReal = localStorage.getItem('nombreUsuario') || 'Estudiante';

    try {
      const res = await fetch(`${API_BASE}/preguntas/${preguntaId}/responder`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ textoRespuesta: texto })
      });
      if (res.ok) {
        setTextosRespuestas({ ...textosRespuestas, [preguntaId]: '' });
        cargarPreguntas();
      }
    } catch (error) {
      console.error("Error de conexión:", error);
    }
  };

  const handleSeleccionarOpcion = (preguntaIndex, opcionIndex) => {
    if (resultadoQuiz) return; 
    setRespuestasAlumno({
      ...respuestasAlumno,
      [preguntaIndex]: opcionIndex
    });
  };

  const handleMarcarCompletada = () => {
    if (claseActiva && !clasesAprobadas.includes(claseActiva.titulo)) {
      const nuevasAprobadas = [...clasesAprobadas, claseActiva.titulo];
      setClasesAprobadas(nuevasAprobadas);
      localStorage.setItem(`aprobadas_${curso._id}`, JSON.stringify(nuevasAprobadas));
    }
  };

  const handleCalificarExamen = async () => {
    try {
      const res = await fetch(`${API_BASE}/quizzes/${quiz._id}/calificar`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ respuestas: respuestasAlumno })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo calificar');

      setResultadoQuiz(data);
      if (data.aprobado) handleMarcarCompletada();
    } catch (error) {
      console.error('Error al calificar:', error);
    }
  };

  let totalClasesDelCurso = 0;
  if (curso && curso.modulos) {
    totalClasesDelCurso = curso.modulos.reduce((total, modulo) => total + modulo.clases.length, 0);
  }
  const curso100PorcientoTerminado = totalClasesDelCurso > 0 && clasesAprobadas.length >= totalClasesDelCurso;

  const obtenerEnlaceSeguro = (url) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) return url.replace('youtube.com/watch?v=', 'youtube.com/embed/').split('&')[0];
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/').split('?')[0];
    return url;
  };

  if (cargando) return (
    <div className="h-screen flex flex-col items-center justify-center bg-gray-50 text-blue-600">
       <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mb-4"></div>
       <div className="text-sm font-bold text-gray-700">Iniciando entorno de aprendizaje...</div>
    </div>
  );
  
  if (!curso) return <div className="h-screen flex items-center justify-center bg-gray-900 text-white font-bold text-xl">Recurso no disponible.</div>;

  const claseEstaAprobada = claseActiva ? clasesAprobadas.includes(claseActiva.titulo) : false;

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans relative">
      
      {/* BOTÓN FLOTANTE DE SOPORTE WHATSAPP */}
      <a 
        href="https://wa.me/5215555555555?text=Hola,%20requiero%20asistencia%20técnica%20con%20la%20plataforma." 
        target="_blank" 
        rel="noopener noreferrer"
        className="fixed bottom-8 right-8 z-50 flex items-center gap-2.5 bg-white border-2 border-green-500 text-green-700 px-5 py-3 rounded-xl shadow-lg hover:bg-green-50 transition-all font-bold text-lg"
      >
        <svg className="w-7 h-7 text-green-500 fill-current" viewBox="0 0 24 24">
          <path d="M12.031 0C5.385 0 0 5.388 0 12.035c0 2.12.553 4.184 1.604 6.008L.511 24l6.113-1.603a11.96 11.96 0 005.407 1.288c6.645 0 12.03-5.388 12.03-12.035C24.062 5.388 18.677 0 12.031 0zm.002 21.684c-1.782 0-3.528-.479-5.06-1.385l-.363-.214-3.765.987.998-3.668-.235-.373A9.972 9.972 0 012.033 12.03c0-5.513 4.488-10.003 10.003-10.003 5.515 0 10.003 4.49 10.003 10.003 0 5.514-4.488 10.003-10.003 10.003zm5.492-7.513c-.302-.15-1.783-.881-2.059-.982-.277-.101-.478-.151-.68.151-.201.302-.782.982-.958 1.183-.176.201-.353.226-.655.075-1.29-.636-2.525-1.527-3.415-2.614-.23-.28-.026-.432.124-.582.136-.135.302-.353.453-.529.151-.176.201-.302.302-.503.101-.201.05-.378-.025-.529-.076-.151-.681-1.642-.932-2.247-.245-.59-.494-.51-.68-.52-.176-.008-.378-.008-.579-.008a1.12 1.12 0 00-.806.378c-.277.302-1.058 1.033-1.058 2.518 0 1.485 1.083 2.92 1.234 3.12.151.201 2.123 3.243 5.141 4.545 1.233.533 2.058.694 2.802.83.655.12 1.547-.114 2.123-.623.579-.508.68-1.18.68-1.558 0-.176-.076-.302-.378-.452z"/>
        </svg>
        Recibir ayuda
      </a>

      {modalCertificado && (
        <div className="fixed inset-0 bg-gray-900/95 z-[100] flex items-center justify-center p-4">
          <div className="bg-white p-6 md:p-12 rounded-2xl relative max-w-[1100px] w-full max-h-[95vh] overflow-y-auto shadow-2xl">
            <button 
              onClick={() => setModalCertificado(false)} 
              className="absolute top-6 right-6 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full w-10 h-10 font-bold flex items-center justify-center transition-all z-50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <Certificado 
              nombreAlumno={localStorage.getItem('nombreUsuario') || 'Estudiante'} 
              nombreCurso={curso.title} 
            />
          </div>
        </div>
      )}

      <nav className="bg-gray-900 text-white p-4 flex items-center justify-between shrink-0 shadow-sm z-20 relative border-b border-gray-800">
        <div className="flex items-center gap-5">
          <Link to="/" className="text-gray-300 hover:text-white transition font-semibold text-sm bg-gray-800 px-4 py-2 rounded-md border border-gray-700">
            Retornar al catálogo
          </Link>
          <h1 className="text-base font-bold border-l border-gray-700 pl-5 hidden md:block text-blue-100">
            Entorno Activo: <span className="text-white ml-1">{curso.title}</span>
          </h1>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-md text-sm font-bold transition shadow-sm border border-blue-500">
          Progreso Académico
        </button>
      </nav>

      <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        
        <div className="flex-1 bg-white flex flex-col relative shadow-xl z-10 overflow-y-auto">
          
          <div className="relative w-full h-64 lg:h-[60vh] bg-black flex items-center justify-center shrink-0 border-b border-gray-200">
            {claseActiva && claseActiva.video ? (
              <iframe 
                key={claseActiva.titulo}
                className="absolute top-0 left-0 w-full h-full"
                src={obtenerEnlaceSeguro(claseActiva.video)} 
                title="Reproductor multimedia" 
                allowFullScreen
              ></iframe>
            ) : (
               <div className="text-gray-600 text-center p-8 flex flex-col items-center">
                  <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                  <p className="font-bold text-lg">Material audiovisual en proceso de carga.</p>
               </div>
            )}
          </div>
          
          <div className="p-8 lg:p-10 shrink-0 border-b border-gray-200 bg-white">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-4 tracking-tight">
              {claseActiva ? claseActiva.titulo : curso.title}
            </h2>
            <p className="text-gray-600 text-lg leading-relaxed max-w-4xl">
              {curso.description || 'Consulta los recursos adjuntos y procede con la evaluación técnica correspondiente.'}
            </p>
          </div>

          {/* 👇 LA NUEVA INTERFAZ AUTOMÁTICA 👇 */}
          {buscandoQuiz ? (
            <div className="p-8 lg:p-12 border-b border-gray-200 bg-white flex justify-center">
               <div className="flex items-center gap-3 text-gray-500 font-bold">
                 <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v2m0 12v2m8-8h-2M6 8h-2m2.828 2.828l-1.414 1.414m12.728 0l-1.414-1.414M6.828 6.828L5.414 5.414m12.728 12.728l-1.414-1.414"/></svg>
                 Sincronizando bloque con el servidor...
               </div>
            </div>
          ) : quiz ? (
            // ================== SECCIÓN DE EXAMEN (Si la clase tiene quiz) ==================
            <div className="p-8 lg:p-10 border-b border-gray-200 bg-slate-50">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
                  Evaluación Técnica
                </h3>
                {resultadoQuiz && (
                  <div className={`px-5 py-2 rounded-lg font-bold text-white shadow-sm ${resultadoQuiz.porcentaje >= 80 ? 'bg-emerald-600' : 'bg-orange-500'}`}>
                    Resultado: {resultadoQuiz.porcentaje}% ({resultadoQuiz.correctas}/{resultadoQuiz.total})
                  </div>
                )}
              </div>

              <div className="space-y-6">
                {quiz.preguntas.map((pregunta, indexPregunta) => (
                  <div key={indexPregunta} className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
                    <p className="font-bold text-lg text-gray-900 mb-5">
                      {indexPregunta + 1}. {pregunta.preguntaTexto}
                    </p>
                    <div className="space-y-3">
                      {pregunta.opciones.map((opcion, indexOpcion) => {
                        let claseBoton = "border-gray-200 text-gray-700 hover:border-blue-300 hover:bg-slate-50";
                        if (respuestasAlumno[indexPregunta] === indexOpcion) claseBoton = "border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600";
                        
                        if (resultadoQuiz) {
                          if (indexOpcion === resultadoQuiz.correctAnswers?.[indexPregunta]) {
                            claseBoton = "border-emerald-500 bg-emerald-50 text-emerald-800 font-bold ring-1 ring-emerald-500"; 
                          } else if (respuestasAlumno[indexPregunta] === indexOpcion && indexOpcion !== resultadoQuiz.correctAnswers?.[indexPregunta]) {
                            claseBoton = "border-red-400 bg-red-50 text-red-700 opacity-70"; 
                          } else {
                            claseBoton = "border-gray-100 text-gray-400 bg-gray-50 opacity-50"; 
                          }
                        }

                        return (
                          <button
                            key={indexOpcion}
                            onClick={() => handleSeleccionarOpcion(indexPregunta, indexOpcion)}
                            disabled={resultadoQuiz !== null}
                            className={`w-full text-left p-4 rounded-xl border-2 transition-all font-medium ${claseBoton}`}
                          >
                            <span className="font-bold mr-3">{String.fromCharCode(65 + indexOpcion)}.</span> {opcion}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {!resultadoQuiz ? (
                <button 
                  onClick={handleCalificarExamen}
                  disabled={Object.keys(respuestasAlumno).length < quiz.preguntas.length}
                  className={`mt-8 w-full py-4 rounded-xl font-bold text-lg text-white shadow-md transition-all ${Object.keys(respuestasAlumno).length < quiz.preguntas.length ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  Procesar Evaluación
                </button>
              ) : (
                <div className="mt-8">
                  <div className={`w-full p-5 rounded-xl font-bold flex items-center justify-center gap-3 border ${resultadoQuiz.porcentaje >= 80 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-orange-50 text-orange-800 border-orange-200'}`}>
                    {resultadoQuiz.porcentaje >= 80 
                      ? <><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg> Competencia acreditada exitosamente.</>
                      : <><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg> Puntaje insuficiente. Se requiere revisión del material.</>}
                  </div>
                </div>
              )}
            </div>
          ) : (
            // ================== SECCIÓN AUTOMÁTICA (Si NO hay examen) ==================
            <div className="p-8 lg:p-12 border-b border-gray-200 bg-white flex flex-col items-center justify-center">
               {!claseEstaAprobada ? (
                 <div className="w-full max-w-md px-6 py-5 bg-blue-50 border border-blue-200 text-blue-800 font-bold rounded-xl flex items-center justify-center gap-3 shadow-sm transition-all duration-500">
                   <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v2m0 12v2m8-8h-2M6 8h-2m2.828 2.828l-1.414 1.414m12.728 0l-1.414-1.414M6.828 6.828L5.414 5.414m12.728 12.728l-1.414-1.414"/></svg>
                   Acreditando visualización automáticamente...
                 </div>
               ) : (
                 <div className="w-full max-w-md px-6 py-5 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl flex items-center justify-center gap-3 shadow-sm transition-all duration-500">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                   Bloque acreditado exitosamente.
                 </div>
               )}

               <button 
                 onClick={handleCrearExamenMagico}
                 className="mt-10 px-4 py-2 text-gray-400 hover:text-gray-600 font-medium rounded-lg text-xs transition-colors border border-transparent hover:border-gray-200"
               >
                 Añadir evaluación de prueba (Privilegios Admin)
               </button>
            </div>
          )}

          <div className="p-8 lg:p-10 bg-white flex-1">
            <h3 className="text-2xl font-bold text-gray-900 mb-8 flex items-center gap-3 border-b border-gray-100 pb-4">
              <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"></path></svg>
              Foro Académico
            </h3>
            
            <form onSubmit={handleEnviarPregunta} className="bg-slate-50 p-6 rounded-xl border border-gray-200 mb-10">
              <textarea 
                value={nuevaPregunta}
                onChange={(e) => setNuevaPregunta(e.target.value)}
                placeholder="Describa su consulta técnica..."
                className="w-full bg-white border border-gray-300 rounded-lg p-4 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none mb-4 resize-none h-28 text-sm"
                required
              ></textarea>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="w-full sm:w-auto">
                  <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-gray-900 transition-colors">
                    <span className="bg-white px-4 py-2.5 rounded-lg border border-gray-300 font-bold flex items-center gap-2 shadow-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path></svg>
                      Adjuntar referencia visual
                    </span>
                    <input type="file" id="file-upload" accept="image/*" onChange={(e) => setImagenAdjunta(e.target.files[0])} className="hidden" />
                    {imagenAdjunta && <span className="text-blue-600 font-bold text-xs truncate max-w-[150px] ml-2">{imagenAdjunta.name}</span>}
                  </label>
                </div>
                <button type="submit" disabled={enviandoPregunta} className={`w-full sm:w-auto px-8 py-2.5 rounded-lg font-bold text-white transition-all shadow-sm ${enviandoPregunta ? 'bg-gray-400' : 'bg-gray-900 hover:bg-gray-800'}`}>
                  {enviandoPregunta ? 'Procesando...' : 'Publicar consulta'}
                </button>
              </div>
            </form>

            <div className="space-y-6">
              {preguntas.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                  <p className="text-gray-500 font-medium">El panel de discusión está abierto para sus consultas técnicas.</p>
                </div>
              ) : (
                preguntas.map((pregunta) => (
                  <div key={pregunta._id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-10 h-10 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center font-bold border border-gray-200">
                        {pregunta.nombreAlumno.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-gray-900 text-sm">{pregunta.nombreAlumno}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{new Date(pregunta.fechaCreacion).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <p className="text-gray-800 mb-5 leading-relaxed text-sm">{pregunta.texto}</p>
                    
                    {pregunta.imagenUrl && (
                      <div className="mb-5">
                        <img src={pregunta.imagenUrl} alt="Evidencia" className="max-h-64 rounded-lg border border-gray-200 cursor-pointer hover:opacity-90 transition-opacity" onClick={() => window.open(pregunta.imagenUrl, '_blank')} />
                      </div>
                    )}
                    
                    {pregunta.respuestas && pregunta.respuestas.length > 0 && (
                      <div className="mt-4 space-y-4 pt-5 border-t border-gray-100">
                        {pregunta.respuestas.map((resp, idx) => (
                          <div key={idx} className={`p-4 rounded-xl text-sm ${resp.rol === 'maestro' ? 'bg-blue-50 border border-blue-100' : 'bg-slate-50 border border-slate-200'}`}>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-bold text-gray-900">{resp.autor}</span>
                              {resp.rol === 'maestro' && <span className="bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wider">Docente</span>}
                            </div>
                            <p className="text-gray-700 leading-relaxed">{resp.textoRespuesta}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="mt-5 flex gap-3">
                      <input 
                        type="text" 
                        placeholder="Aporte técnico a la discusión..." 
                        value={textosRespuestas[pregunta._id] || ''}
                        onChange={(e) => handleCambioRespuesta(pregunta._id, e.target.value)}
                        className="flex-1 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                      />
                      <button onClick={() => handleEnviarRespuesta(pregunta._id)} className="bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm">
                        Responder
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* LADO DERECHO: TEMARIO */}
        <div className="w-full lg:w-[420px] bg-slate-50 border-l border-gray-200 overflow-y-auto shrink-0 flex flex-col z-0 relative">
          <div className="p-8 border-b border-gray-200 bg-white sticky top-0 z-10 shadow-sm">
             <div className="flex items-center gap-4 mb-5">
               {curso.partnerLogo ? (
                  <img src={curso.partnerLogo} alt="Logo Institucional" className="h-10 object-contain" />
               ) : (
                  <div className="w-12 h-12 bg-gray-900 text-white rounded-xl flex items-center justify-center font-bold text-xl shadow-sm">
                     {curso.partnerName ? curso.partnerName.charAt(0) : 'G'}
                  </div>
               )}
               <div>
                  <h3 className="font-extrabold text-gray-900 text-lg leading-tight">Estructura Académica</h3>
                  <p className="text-xs text-gray-500 font-medium mt-1 uppercase tracking-wider">{curso.partnerName || 'GOCAC'}</p>
               </div>
             </div>
             
             <div className="w-full bg-gray-100 rounded-full h-2.5 mt-2 overflow-hidden">
                <div 
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-700 ease-out" 
                  style={{ width: `${totalClasesDelCurso > 0 ? (clasesAprobadas.length / totalClasesDelCurso) * 100 : 0}%` }}
                ></div>
             </div>
             <p className="text-xs text-gray-600 font-bold mt-3 text-right">
                Progreso: {clasesAprobadas.length} / {totalClasesDelCurso} bloques
             </p>
          </div>
          
          <div className="flex flex-col pb-10">
            {curso.modulos && curso.modulos.length > 0 ? (
               curso.modulos.map((modulo, indexModulo) => (
                 <div key={indexModulo} className="border-b border-gray-200 bg-white mb-3 shadow-sm">
                   <div className="p-5 bg-slate-100 font-bold text-gray-900 text-sm border-b border-gray-200 flex items-center justify-between">
                     <span>{modulo.titulo}</span>
                     <span className="bg-white border border-gray-200 text-gray-500 text-xs px-2 py-1 rounded font-semibold">{modulo.clases.length} hrs</span>
                   </div>
                   <div className="divide-y divide-gray-50">
                     {modulo.clases.map((clase, indexClase) => {
                       const estaAprobada = clasesAprobadas.includes(clase.titulo);
                       return (
                         <button 
                           key={indexClase}
                           onClick={() => setClaseActiva(clase)}
                           className={`w-full text-left p-5 flex items-center justify-between transition-colors ${
                             claseActiva && claseActiva.titulo === clase.titulo 
                               ? 'bg-blue-50 border-l-4 border-blue-600' 
                               : 'border-l-4 border-transparent hover:bg-slate-50'
                           }`}
                         >
                           <div className="flex items-center gap-4 w-4/5">
                             {estaAprobada ? (
                               <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                               </div>
                             ) : claseActiva && claseActiva.titulo === clase.titulo ? (
                               <div className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center shrink-0">
                                 <div className="w-2.5 h-2.5 bg-blue-700 rounded-full"></div>
                               </div>
                             ) : (
                               <div className="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center shrink-0"></div>
                             )}
                             <span className={`text-sm truncate ${estaAprobada ? 'text-gray-500 font-medium' : claseActiva && claseActiva.titulo === clase.titulo ? 'font-bold text-blue-900' : 'text-gray-700 font-medium'}`}>
                               {clase.titulo}
                             </span>
                           </div>
                         </button>
                       );
                     })}
                   </div>
                 </div>
               ))
            ) : (
               <div className="p-10 text-center text-gray-500">
                  <p className="font-medium text-sm">Temario en desarrollo.</p>
               </div>
            )}
            
            {curso100PorcientoTerminado && (
                <div className="mt-8 mx-5 p-8 rounded-2xl bg-gray-900 border border-gray-800 text-center shadow-2xl">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner">
                      <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm0 2.236l7.92 4.316L12 13.868 4.08 9.552 12 5.236zM3.488 13.565L12 18.204l8.512-4.639v2.247l-8.512 4.639-8.512-4.639v-2.247z"></path></svg>
                    </div>
                    <h4 className="font-extrabold text-xl text-white mb-2">Programa Finalizado</h4>
                    <p className="text-gray-400 text-sm mb-8 leading-relaxed">Competencias técnicas acreditadas al 100%.</p>
                    
                    <button 
                      onClick={() => setModalCertificado(true)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-3.5 rounded-xl shadow-md transition-all"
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