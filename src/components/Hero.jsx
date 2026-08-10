import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Hero = () => {
  // 👇 1. Leemos la memoria para saber si hay sesión iniciada
  const { user } = useAuth();
  const usuario = user?.nombre;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-[#1f2431] rounded-2xl overflow-hidden flex flex-col md:flex-row items-center justify-between relative shadow-lg">
        
        <div className="p-8 md:p-12 z-10 w-full md:w-1/2 text-white flex flex-col items-start">
          
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shrink-0 shadow-sm">
              <img 
                src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg" 
                alt="Google" 
                className="w-5 h-5 object-contain" 
              />
            </div>
            <span className="font-bold text-xl tracking-wide">Google</span>
          </div>
          
          <h1 className="text-3xl md:text-5xl font-bold mb-5 leading-tight">
            Domine las habilidades de IA más demandadas
          </h1>
          
          <p className="text-lg md:text-xl mb-8 text-gray-300">
            De la mano de los expertos en IA de Google.
          </p>
          
          {/* 👇 2. El botón ahora toma decisiones inteligentemente 👇 */}
          <Link 
            to={usuario ? "/?search=Inteligencia artificial" : "/login"} 
            className="bg-white text-blue-600 font-bold py-3 px-6 rounded-md hover:bg-gray-100 transition-colors flex items-center gap-2 shadow-sm hover:shadow-md"
          >
            {usuario ? "Explorar cursos de IA" : "Inscríbete ahora"}
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </Link>
        </div>

        <div className="w-full md:w-1/2 h-64 md:h-full md:absolute md:right-0 md:top-0 md:bottom-0">
          <div className="absolute inset-0 bg-gradient-to-r from-[#1f2431] via-[#1f2431]/90 to-transparent z-10 hidden md:block"></div>
          <img
            src="https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=800&q=80"
            alt="Estudiante aprendiendo"
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
        </div>

      </div>
    </div>
  );
};

export default Hero;