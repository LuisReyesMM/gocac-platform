
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  BriefcaseBusiness,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  LogOut,
  Check
} from 'lucide-react';

import gocacLogo from '../assets/logo.png';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const usuario = localStorage.getItem('nombreUsuario');
  const rol = localStorage.getItem('rolUsuario');

  const isAdmin = rol === 'admin';
  const isInstructor = rol === 'maestro' || isAdmin;

  const workspace = location.pathname.startsWith('/teacher')
    ? 'Instructor'
    : isAdmin
      ? 'Administrador'
      : isInstructor
        ? 'Instructor'
        : 'Estudiante';

  const workspaces = [
    ...(isAdmin ? [{
      title: 'Administrador',
      description: 'Gestión de la plataforma',
      path: '/admin',
      Icon: ShieldCheck
    }] : []),

    ...(isInstructor ? [{
      title: 'Instructor',
      description: 'Crear y administrar cursos',
      path: '/teacher',
      Icon: GraduationCap
    }] : [])
  ];

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleCerrarSesion = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nombreUsuario');
    localStorage.removeItem('rolUsuario');
    localStorage.removeItem('usuarioId');

    setMenuOpen(false);
    navigate('/');
  };

  const queryParams = new URLSearchParams(location.search);
  const searchQuery = queryParams.get('search') || '';

  const handleSearch = (event) => {
    const valor = event.target.value;

    if (valor) {
      navigate(`/?search=${encodeURIComponent(valor)}`);
    } else {
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">

      {/* Barra institucional */}
      <div className="hidden md:flex justify-center gap-7 bg-[#101C32] text-white text-xs font-semibold py-2 px-4">

        <Link to="/" className="hover:text-blue-200 transition">
          Para individuos
        </Link>

        <Link to="/?search=empresas" className="hover:text-blue-200 transition">
          Para empresas
        </Link>

        <Link to="/?search=universidades" className="hover:text-blue-200 transition">
          Para universidades
        </Link>

        <Link to="/?search=gobiernos" className="hover:text-blue-200 transition">
          Para gobiernos
        </Link>

      </div>

      {/* Navegación principal */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex items-center justify-between min-h-20 gap-3 lg:gap-5">

          {/* Identidad institucional */}
          <div className="flex items-center gap-4 shrink-0">

            <Link to="/" className="hover:opacity-80 transition">
              <img
                src={gocacLogo}
                alt="GO CAC"
                className="h-12 sm:h-14 w-auto"
              />
            </Link>

            <Link
              to="/?search="
              className="hidden md:flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-blue-700 transition"
            >
              Explorar
              <ChevronDown size={16} />
            </Link>

          </div>

          {/* Buscador */}
          <div className="hidden lg:flex flex-1 min-w-0 max-w-2xl">

            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                navigate(
                  searchQuery
                    ? `/?search=${encodeURIComponent(searchQuery)}`
                    : '/'
                );
              }}
              className="flex items-center w-full rounded-full border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-200 transition"
            >

              <input
                type="search"
                aria-label="Buscar cursos"
                value={searchQuery}
                onChange={handleSearch}
                placeholder="¿Qué deseas aprender en GOCAC?"
                className="w-full min-w-0 px-4 py-3 text-sm text-slate-700 outline-none"
              />

              <button
                type="submit"
                aria-label="Buscar"
                className="bg-blue-700 hover:bg-blue-800 text-white px-5 py-3 transition"
              >
                <Search size={19} />
              </button>

            </form>

          </div>

          {/* Acciones de usuario */}
          <div className="flex items-center gap-3 shrink-0">

            {usuario ? (

              <div
                ref={menuRef}
                className="relative flex items-center gap-3 lg:gap-4"
              >

                {/* Selector profesional de espacio de trabajo */}
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-expanded={menuOpen}
                  aria-controls="workspace-menu"
                  aria-label="Seleccionar espacio de trabajo"
                  className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-left hover:bg-blue-50 hover:border-blue-400 transition focus-visible:outline-2 focus-visible:outline-blue-600"
                >

                  <BriefcaseBusiness
                    size={21}
                    strokeWidth={1.8}
                    className="text-blue-800 shrink-0"
                  />

                  <div className="hidden sm:block">

                    <span className="block text-[10px] font-medium text-slate-500">
                      Espacio de trabajo
                    </span>

                    <span className="block text-sm font-semibold text-slate-900">
                      {workspace}
                    </span>

                  </div>

                  <ChevronDown
                    size={15}
                    className={`text-slate-500 transition-transform duration-200 ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                  />

                </button>

                {/* Separador */}
                <div className="hidden xl:block h-8 w-px bg-slate-200" />

                {/* Identidad del usuario */}
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-label="Opciones de usuario"
                  aria-expanded={menuOpen}
                  aria-controls="workspace-menu"
                  className="flex items-center gap-2.5 rounded-xl hover:bg-slate-50 p-1 transition"
                >

                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-800 text-white font-semibold text-sm shrink-0">
                    {usuario.charAt(0).toUpperCase()}
                  </div>

                  <div className="hidden xl:block text-left max-w-36">

                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {usuario}
                    </span>

                    <span className="block text-xs text-slate-500">
                      GO CAC
                    </span>

                  </div>

                </button>

                {/* Menú desplegable */}
                {menuOpen && (

                  <div
                    id="workspace-menu"
                    className="absolute right-0 top-full mt-3 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 z-50"
                  >

                    <div className="px-3 py-3">

                      <p className="text-sm font-semibold text-slate-900">
                        {usuario}
                      </p>

                      <p className="text-xs text-slate-500 mt-1">
                        Cuenta GO CAC
                      </p>

                    </div>

                    <div className="border-t border-slate-100 my-1" />

                    {workspaces.length > 0 && (

                      <>

                        <p className="px-3 py-2 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                          Espacios de trabajo
                        </p>

                        {workspaces.map((item) => (

                          <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => setMenuOpen(false)}
                            className={`flex items-center gap-3 rounded-xl px-3 py-3 transition ${
                              workspace === item.title
                                ? 'bg-blue-50 text-blue-800'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >

                            <item.Icon
                              size={22}
                              strokeWidth={1.8}
                              className="shrink-0"
                            />

                            <div className="flex-1">

                              <p className="text-sm font-semibold">
                                {item.title}
                              </p>

                              <p className="text-xs text-slate-500 mt-0.5">
                                {item.description}
                              </p>

                            </div>

                            {workspace === item.title && (
                              <Check size={17} className="text-blue-700" />
                            )}

                          </Link>

                        ))}

                        <div className="border-t border-slate-100 my-2" />

                      </>

                    )}

                    {/* Acceso a los cursos adquiridos */}
                    <Link
                      to="/mis-clases"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-slate-700 hover:bg-slate-50 transition"
                    >
                      <BookOpen size={20} strokeWidth={1.8} />
                      <span className="text-sm font-medium">
                        Mis clases
                      </span>
                    </Link>

                    <div className="border-t border-slate-100 my-2" />

                    {/* Cerrar sesión */}
                    <button
                      type="button"
                      onClick={handleCerrarSesion}
                      className="flex items-center gap-3 w-full rounded-xl px-3 py-3 text-red-600 hover:bg-red-50 text-left transition"
                    >
                      <LogOut size={20} strokeWidth={1.8} />
                      <span className="text-sm font-semibold">
                        Cerrar sesión
                      </span>
                    </button>

                  </div>

                )}

              </div>

            ) : (

              <>

                <Link
                  to="/login"
                  className="text-blue-700 font-semibold text-sm hover:text-blue-900 transition"
                >
                  Iniciar sesión
                </Link>

                <Link
                  to="/login"
                  className="hidden sm:block bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 transition"
                >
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
