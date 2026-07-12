import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import gocacLogo from '../assets/logo.png'; 

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Leemos el nombre y también el ROL del usuario
  const usuario = localStorage.getItem('nombreUsuario');
  const rol = localStorage.getItem('rolUsuario');

  const handleCerrarSesion = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nombreUsuario');
    localStorage.removeItem('rolUsuario');
    localStorage.removeItem('usuarioId');
    navigate('/'); 
  };

  const queryParams = new URLSearchParams(location.search);
  const searchQuery = queryParams.get('search') || '';

  const handleSearch = (e) => {
    const valor = e.target.value;
    if (valor) {
      navigate(`/?search=${valor}`);
    } else {
      navigate('/');
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      {/* Barra superior oscura */}
      <div className="bg-gray-900 text-white text-xs py-2 px-4 flex justify-center gap-6 font-bold hidden md:flex">
        <Link to="/" className="cursor-pointer hover:text-blue-300 transition">Para individuos</Link>
        <Link to="/?search=empresas" className="cursor-pointer hover:text-blue-300 transition">Para empresas</Link>
        <Link to="/?search=universidades" className="cursor-pointer hover:text-blue-300 transition">Para universidades</Link>
        <Link to="/?search=gobiernos" className="cursor-pointer hover:text-blue-300 transition">Para gobiernos</Link>
      </div>

      {/* Navegación principal */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20 gap-4">
          
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center hover:opacity-80 transition">
              <img src={gocacLogo} alt="GOCAC Logo" className="h-14 w-auto" />
            </Link>
            
            <Link to="/?search=" className="hidden md:flex items-center gap-2 bg-transparent hover:bg-gray-50 px-2 py-2 rounded-md font-bold text-gray-700 hover:text-blue-600 transition">
              Explorar
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
              </svg>
            </Link>
          </div>

          {/* Centro: Buscador */}
          <div className="flex-1 max-w-2xl hidden lg:flex">
            <div className="relative w-full flex items-center shadow-sm rounded-full hover:shadow-md transition-shadow">
              <input 
                type="text" 
                value={searchQuery}
                onChange={handleSearch}
                placeholder="¿Qué deseas aprender en GOCAC?" 
                className="w-full border border-gray-900 border-r-0 rounded-l-full px-5 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
              />
              <button className="bg-blue-600 text-white px-5 py-2 rounded-r-full hover:bg-blue-700 transition flex items-center justify-center border border-blue-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
              </button>
            </div>
          </div>

          {/* Derecha: Usuario */}
          <div className="flex items-center gap-4">
            {usuario ? (
              <div className="flex items-center gap-4">
                
                {/* 👇 BOTÓN EXCLUSIVO PARA ADMINISTRADORES 👇 */}
                {rol === 'admin' && (
                  <Link 
                    to="/admin" 
                    className="bg-blue-900 text-white px-4 py-2 rounded-md text-sm font-bold hover:bg-blue-800 transition shadow-sm hidden md:block"
                  >
                    ⚙️ Panel Admin
                  </Link>
                )}

                {/* 👇 NUEVO BOTÓN PARA SUBIR CURSOS (Admins y Maestros) 👇 */}
                {(rol === 'admin' || rol === 'maestro') && (
                  <Link 
                    to="/teacher" 
                    className="bg-emerald-600 text-white px-4 py-2 rounded-md text-sm font-bold hover:bg-emerald-700 transition shadow-sm hidden md:block"
                  >
                    👨‍🏫 Panel Instructor
                  </Link>
                )}

                <div className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded-md transition">
                  <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
                    {usuario.charAt(0).toUpperCase()} 
                  </div>
                  <span className="font-bold text-gray-700 text-sm hidden md:block">
                    {usuario}
                  </span>
                </div>
                <button 
                  onClick={handleCerrarSesion}
                  className="text-sm font-bold text-gray-500 hover:text-red-600 transition"
                >
                  Salir
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="text-blue-600 font-bold hover:text-blue-800 text-sm transition">
                  Iniciar sesión
                </Link>
                <Link to="/login" className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-bold hover:bg-blue-700 transition hidden sm:block shadow-sm hover:shadow-md">
                  Únete a GOCAC gratis
                </Link>
              </>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};

export default Navbar;