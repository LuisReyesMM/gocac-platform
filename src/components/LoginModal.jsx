import React from 'react';

const LoginModal = ({ isOpen, onClose }) => {
  // Si isOpen es falso, no dibujamos nada en la pantalla
  if (!isOpen) return null;

  return (
    // Fondo oscuro semi-transparente que cubre toda la pantalla
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      
      {/* Tarjeta blanca central */}
      <div className="bg-white rounded-2xl w-full max-w-md p-8 relative shadow-2xl animate-fade-in">
        
        {/* Botón de cerrar (la tachita en la esquina) */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Encabezado del formulario */}
        <h2 className="text-2xl font-bold text-gray-900 mb-2">¡Bienvenido de nuevo!</h2>
        <p className="text-sm text-gray-600 mb-6">Inicia sesión para continuar tu aprendizaje.</p>

        {/* Formulario */}
        <form className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
            <input 
              type="email" 
              placeholder="nombre@correo.com"
              className="w-full px-4 py-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
            <input 
              type="password" 
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
            />
          </div>

          <div className="flex justify-between items-center text-sm">
            <label className="flex items-center gap-2 cursor-pointer text-gray-600">
              <input type="checkbox" className="rounded text-blue-600 focus:ring-blue-500" />
              Recordarme
            </label>
            <a href="#" className="text-blue-600 font-medium hover:underline">¿Olvidaste tu contraseña?</a>
          </div>

          {/* Botón principal */}
          <button 
            type="button" 
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-md hover:bg-blue-700 transition-colors mt-2"
          >
            Iniciar Sesión
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          ¿No tienes una cuenta? <a href="#" className="text-blue-600 font-bold hover:underline">Regístrate gratis</a>
        </p>
      </div>
    </div>
  );
};

export default LoginModal;