import React from 'react';

const Footer = () => {
  return (
    // Cambiamos el fondo al azul oscuro elegante y quitamos el borde superior
    <footer className="bg-[#1f2431] pt-16 pb-8 text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          
          <div>
            {/* Los títulos ahora son blancos */}
            <h4 className="font-bold mb-4 text-white">Gocac</h4>
            {/* Los enlaces son gris claro y al pasar el mouse brillan en azul claro */}
            <ul className="space-y-3 text-sm text-gray-300">
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Acerca de</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Qué ofrecemos</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Liderazgo</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Carreras</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Catálogo</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold mb-4 text-white">Comunidad</h4>
            <ul className="space-y-3 text-sm text-gray-300">
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Estudiantes</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Socios</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Desarrolladores</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Beta Testers</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Blog</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold mb-4 text-white">Más</h4>
            <ul className="space-y-3 text-sm text-gray-300">
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Prensa</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Inversores</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Términos</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Privacidad</a></li>
              <li><a href="#" className="hover:text-blue-400 hover:underline transition-colors">Ayuda</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4 text-white">Proximamente nuestra app en:</h4>
            <div className="flex flex-col gap-3">
              {/* Ajusté los botones para que destaquen sobre el fondo oscuro usando un borde sutil */}
              <button className="bg-black/50 border border-gray-600 text-white px-4 py-2 rounded-md flex items-center gap-3 w-max hover:bg-black transition-colors">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.04 2.26-.79 3.59-.76 1.34.04 2.45.62 3.11 1.58-2.61 1.56-2.16 5.16.59 6.27-.61 1.63-1.43 3.39-2.37 5.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.37-2.02 4.36-3.74 4.25z"/></svg>
                <div className="text-left">
                  <div className="text-[10px] leading-none text-gray-400"></div>
                  <div className="text-sm font-bold leading-tight text-white">App Store</div>
                </div>
              </button>
              <button className="bg-black/50 border border-gray-600 text-white px-4 py-2 rounded-md flex items-center gap-3 w-max hover:bg-black transition-colors">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M3.6 20.62l10.84-6.26-2.58-2.58-8.26 8.84zm-1.12-1.3L10.3 11.5 2.15 3.35c-.1.25-.15.54-.15.85v15.6c0 .32.06.62.17.87L11.85 12 2.48 19.32zM21.2 13.4l-5.6-3.24-1.9 1.9 1.9 1.9 5.6-3.24c.75-.43.75-1.13 0-1.57zM14.46 8.44L3.62 2.18C3.38 2.05 3.1 2 2.82 2l8.26 8.84 3.38-2.4z"/></svg>
                <div className="text-left">
                  <div className="text-[10px] leading-none text-gray-400"></div>
                  <div className="text-sm font-bold leading-tight text-white">Google Play</div>
                </div>
              </button>
            </div>
          </div>

        </div>

        {/* Línea divisoria más oscura para que no resalte de más */}
        <div className="border-t border-gray-700 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-sm text-gray-400">
            © 2026 Gocac Inc. Todos los derechos reservados.
          </div>
          
          <div className="flex gap-4">
            <a href="#" className="text-gray-400 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M24 4.56c-.88.39-1.83.65-2.83.77 1.02-.61 1.8-1.57 2.17-2.72-.95.56-2.01.97-3.13 1.19-.9-.96-2.18-1.56-3.59-1.56-2.71 0-4.91 2.2-4.91 4.91 0 .38.04.76.13 1.12C7.69 8.09 4.07 6.13 1.64 3.16c-.42.72-.66 1.56-.66 2.47 0 1.7.87 3.2 2.18 4.08-.81-.03-1.57-.25-2.23-.62v.06c0 2.38 1.69 4.37 3.94 4.82-.41.11-.84.17-1.29.17-.32 0-.62-.03-.92-.09.63 1.95 2.44 3.37 4.59 3.41-1.68 1.32-3.8 2.1-6.1 2.1-.4 0-.79-.02-1.18-.07 2.18 1.4 4.76 2.21 7.55 2.21 9.06 0 14.01-7.51 14.01-14.01 0-.21 0-.42-.02-.63.96-.69 1.8-1.56 2.46-2.55z"/></svg>
            </a>
            <a href="#" className="text-gray-400 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.43.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.43.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.43-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07 4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.43-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07s3.67-.01 4.95-.07c1.28-.06 2.15-.26 2.91-.56.79-.31 1.46-.72 2.12-1.38.66-.66 1.07-1.33 1.38-2.12.3-.76.5-1.63.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.28-.26-2.15-.56-2.91-.31-.79-.72-1.46-1.38-2.12-.66-.66-1.33-1.07-2.12-1.38-.76-.3-1.63-.5-2.91-.56C15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 1018.16 12 6.16 6.16 0 0012 5.84zm0 10.16A4 4 0 1116 12a4 4 0 01-4 4zm3.88-9.52a1.44 1.44 0 11-2.88 0 1.44 1.44 0 012.88 0z"/></svg>
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;