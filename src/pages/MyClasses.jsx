import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const MyClasses = () => {
  const [misCursos, setMisCursos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const navigate = useNavigate();

  const nombreUsuario = localStorage.getItem('nombreUsuario') || 'Estudiante';
  const usuarioId = localStorage.getItem('usuarioId');

  useEffect(() => {
    if (!usuarioId) {
      navigate('/login');
      return;
    }

    const cargarMisCursos = async () => {
      try {
        const res = await apiFetch(`/api/mis-cursos/${usuarioId}`);
        if (res.ok) {
          const data = await res.json();
          setMisCursos(data);
        }
      } catch (error) {
        console.error("Error al cargar los cursos del estudiante:", error);
      } finally {
        setCargando(false);
      }
    };

    cargarMisCursos();
  }, [usuarioId, navigate]);

  if (cargando) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mb-4"></div>
         <p className="font-bold text-gray-700">Cargando tu entorno de aprendizaje...</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen font-sans pb-20">
      
      {/* Cabecera del Portal del Estudiante */}
      <div className="bg-gray-900 text-white py-16 border-b border-gray-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/az-subtle.png')] z-0"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex items-center gap-4 mb-4">
             <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg border-2 border-gray-700">
               {nombreUsuario.charAt(0).toUpperCase()}
             </div>
             <div>
               <h1 className="text-3xl font-extrabold tracking-tight">Bienvenido de vuelta, {nombreUsuario}</h1>
               <p className="text-gray-400 font-medium mt-1">Tu panel de progreso académico corporativo</p>
             </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        <div className="flex items-center justify-between mb-8 border-b border-gray-200 pb-4">
           <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Programas en curso</h2>
           <span className="bg-blue-50 text-blue-700 font-bold px-4 py-1.5 rounded-full text-sm border border-blue-100">
             {misCursos.length} {misCursos.length === 1 ? 'inscripción' : 'inscripciones'}
           </span>
        </div>

        {misCursos.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-16 text-center flex flex-col items-center">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Aún no tienes programas activos</h3>
            <p className="text-gray-500 max-w-md mx-auto mb-8">Explora nuestro catálogo de especializaciones y comienza a desarrollar competencias de alta demanda en la industria.</p>
            <Link to="/" className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3.5 rounded-xl shadow-md transition-all">
              Explorar catálogo académico
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {misCursos.map((curso) => (
              <div key={curso._id} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col h-full group">
                
                {/* Portada del curso */}
                <div className="h-40 bg-gray-900 relative flex items-center justify-center overflow-hidden shrink-0">
                  <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/black-linen.png')]"></div>
                  <svg className="w-16 h-16 text-gray-700 relative z-10 group-hover:scale-110 transition-transform duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  <div className="absolute top-4 left-4 bg-white/10 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full border border-white/20">
                    {curso.category || 'General'}
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-extrabold text-gray-900 text-lg mb-3 leading-tight group-hover:text-blue-600 transition-colors">
                    {curso.title}
                  </h3>
                  <p className="text-sm text-gray-500 mb-6 line-clamp-2">
                    Instructor: {curso.partnerName || 'GOCAC'}
                  </p>
                  
                  {/* Falsa barra de progreso para incentivar al alumno */}
                  <div className="mt-auto mb-6">
                    <div className="flex justify-between text-xs font-bold text-gray-700 mb-2">
                      <span>Progreso del programa</span>
                      <span className="text-blue-600">{curso.progreso || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${curso.progreso || 0}%` }}></div>
                    </div>
                  </div>

                  <Link 
                    to={`/clase/${curso._id}`}
                    className="w-full block text-center bg-gray-50 hover:bg-blue-50 text-gray-900 hover:text-blue-700 font-bold py-3 rounded-xl border border-gray-200 hover:border-blue-200 transition-all text-sm"
                  >
                    Ingresar al Aula Virtual
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyClasses;