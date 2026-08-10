import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Hero = () => {
  const { user } = useAuth();
  const usuario = user?.nombre;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-2xl bg-[#1f2431] shadow-lg md:flex-row">
        <div className="z-10 flex w-full flex-col items-start p-8 text-white md:w-1/2 md:p-12">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
              <img
                src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/google/google-original.svg"
                alt="Google"
                width="20"
                height="20"
                decoding="async"
                className="h-5 w-5 object-contain"
              />
            </div>

            <span className="text-xl font-bold tracking-wide">
              Google
            </span>
          </div>

          <h1 className="mb-5 text-3xl font-bold leading-tight md:text-5xl">
            Domine las habilidades de IA más demandadas
          </h1>

          <p className="mb-8 text-lg text-gray-300 md:text-xl">
            De la mano de los expertos en IA de Google.
          </p>

          <Link
            to={
              usuario
                ? '/?search=Inteligencia artificial'
                : '/login'
            }
            className="flex items-center gap-2 rounded-md bg-white px-6 py-3 font-bold text-blue-600 shadow-sm transition-colors hover:bg-gray-100 hover:shadow-md"
          >
            {usuario
              ? 'Explorar cursos de IA'
              : 'Inscríbete ahora'}

            <svg
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </Link>
        </div>

        <div className="h-64 w-full md:absolute md:bottom-0 md:right-0 md:top-0 md:h-full md:w-1/2">
          <div className="absolute inset-0 z-10 hidden bg-gradient-to-r from-[#1f2431] via-[#1f2431]/90 to-transparent md:block" />

          <img
            src="https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=800&q=75"
            alt="Estudiante aprendiendo inteligencia artificial"
            width="800"
            height="533"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        </div>
      </div>
    </div>
  );
};

export default Hero;