import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [esRegistro, setEsRegistro] = useState(false);
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Nuevos estados para los datos corporativos
  const [cargo, setCargo] = useState('');
  const [empresa, setEmpresa] = useState('');
  
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });

  const handleSubmit = async (e) => {
    e.preventDefault(); 
    setMensaje({ texto: 'Iniciando conexión segura...', tipo: 'info' });

    const endpoint = esRegistro 
      ? 'https://api-salud-backend.onrender.com/api/auth/register'
      : 'https://api-salud-backend.onrender.com/api/auth/login';
      
    // Incluimos los nuevos campos al enviar el registro
    const datosAEnviar = esRegistro 
      ? { nombre, email, password, cargo, empresa } 
      : { email, password };

    try {
      const respuesta = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosAEnviar)
      });

      const datosRecibidos = await respuesta.json();

      if (respuesta.ok) {
        setMensaje({ texto: 'Autenticación exitosa', tipo: 'exito' });
        
        localStorage.setItem('token', datosRecibidos.token);
        localStorage.setItem('nombreUsuario', datosRecibidos.user.nombre);
        localStorage.setItem('rolUsuario', datosRecibidos.user.rol); 
        localStorage.setItem('usuarioId', datosRecibidos.user.id); 
        
        setTimeout(() => {
          window.location.href = '/'; 
        }, 1000);
        
      } else {
        setMensaje({ texto: datosRecibidos.error, tipo: 'error' });
      }
    } catch (error) {
      setMensaje({ texto: 'Error de conexión con el servidor', tipo: 'error' });
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-200">
        
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-blue-600 mb-2 tracking-widest">GOCAC</h2>
          <h1 className="text-2xl font-bold text-gray-900">
            {esRegistro ? 'Crear cuenta profesional' : 'Acceso a la plataforma'}
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            Desarrolla habilidades técnicas de alta demanda.
          </p>
        </div>

        {mensaje.texto && (
          <div className={`p-4 rounded-lg text-sm mb-6 font-bold text-center border ${
            mensaje.tipo === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 
            mensaje.tipo === 'exito' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
            'bg-blue-50 text-blue-700 border-blue-200'
          }`}>
            {mensaje.texto}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          {esRegistro && (
            <>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Nombre completo</label>
                <input 
                  type="text" 
                  required={esRegistro}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
                  placeholder="Ej. Salvador Martínez"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Cargo actual</label>
                  <input 
                    type="text" 
                    value={cargo}
                    onChange={(e) => setCargo(e.target.value)}
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
                    placeholder="Ej. Analista Web"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Empresa</label>
                  <input 
                    type="text" 
                    value={empresa}
                    onChange={(e) => setEmpresa(e.target.value)}
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
                    placeholder="Ej. TechCorp"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Correo electrónico corporativo</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
              placeholder="correo@empresa.com"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Contraseña segura</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all mt-6"
          >
            {esRegistro ? 'Crear cuenta' : 'Acceder'}
          </button>
        </form>

        <div className="mt-8 text-center pt-6 border-t border-gray-100">
          <p className="text-sm text-gray-600 font-medium">
            {esRegistro ? '¿Ya posees una cuenta?' : '¿Usuario nuevo en la plataforma?'}
            <button 
              onClick={() => {
                setEsRegistro(!esRegistro);
                setMensaje({ texto: '', tipo: '' });
              }} 
              type="button"
              className="ml-2 font-bold text-blue-600 hover:text-blue-800 transition-colors"
            >
              {esRegistro ? 'Iniciar sesión' : 'Registrarse'}
            </button>
          </p>
        </div>
        
      </div>
    </div>
  );
};

export default Login;