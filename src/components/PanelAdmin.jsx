import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE, authHeaders } from '../lib/api';

const PanelAdmin = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  const navigate = useNavigate();

  // Verificamos por seguridad que solo entre el admin
  useEffect(() => {
    const rol = localStorage.getItem('rolUsuario');
    if (rol !== 'admin') {
      navigate('/'); // Si no es admin, lo expulsamos a la página principal
    } else {
      cargarUsuarios();
    }
  }, [navigate]);

  const cargarUsuarios = async () => {
    try {
      const respuesta = await fetch(`${API_BASE}/usuarios`, { headers: authHeaders() });
      const datos = await respuesta.json();
      setUsuarios(datos);
    } catch (error) {
      setMensaje({ texto: 'Error al cargar la lista de usuarios', tipo: 'error' });
    }
  };

  const cambiarRol = async (usuarioId, nuevoRol) => {
    try {
      setMensaje({ texto: 'Actualizando rol...', tipo: 'info' });
      const respuesta = await fetch(`${API_BASE}/usuarios/rol`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ usuarioId, nuevoRol })
      });

      if (respuesta.ok) {
        setMensaje({ texto: '¡Rol actualizado con éxito!', tipo: 'exito' });
        cargarUsuarios(); // Recargamos la tabla para ver el cambio
        
        // Desaparecer el mensaje después de 3 segundos
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 3000);
      } else {
        setMensaje({ texto: 'Hubo un problema al actualizar', tipo: 'error' });
      }
    } catch (error) {
      setMensaje({ texto: 'Error de conexión con el servidor', tipo: 'error' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 font-sans min-h-[80vh]">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Panel de Administración</h1>
        <button 
          onClick={() => navigate('/')}
          className="text-blue-600 font-bold hover:underline"
        >
          Volver al Inicio
        </button>
      </div>

      {mensaje.texto && (
        <div className={`p-4 rounded-lg mb-6 font-bold text-center border ${
          mensaje.tipo === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 
          mensaje.tipo === 'exito' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
          'bg-blue-50 text-blue-700 border-blue-200'
        }`}>
          {mensaje.texto}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-900 text-white text-sm uppercase tracking-wider">
                <th className="p-4 font-bold">Nombre</th>
                <th className="p-4 font-bold">Correo</th>
                <th className="p-4 font-bold">Empresa</th>
                <th className="p-4 font-bold text-center">Rol Actual</th>
                <th className="p-4 font-bold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {usuarios.map((user) => (
                <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 font-bold text-gray-900">{user.nombre}</td>
                  <td className="p-4 text-gray-600">{user.email}</td>
                  <td className="p-4 text-gray-600">{user.empresa || '-'}</td>
                  <td className="p-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      user.rol === 'admin' ? 'bg-purple-100 text-purple-700' :
                      user.rol === 'maestro' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {user.rol}
                    </span>
                  </td>
                  <td className="p-4 text-center flex justify-center gap-2">
                    {/* Botones para cambiar el rol rápidamente */}
                    {user.rol !== 'alumno' && (
                      <button onClick={() => cambiarRol(user._id, 'alumno')} className="bg-gray-200 text-gray-700 text-xs font-bold px-3 py-1 rounded hover:bg-gray-300 transition">
                        Hacer Alumno
                      </button>
                    )}
                    {user.rol !== 'maestro' && (
                      <button onClick={() => cambiarRol(user._id, 'maestro')} className="bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded hover:bg-blue-700 transition">
                        Hacer Maestro
                      </button>
                    )}
                    {user.rol !== 'admin' && (
                      <button onClick={() => cambiarRol(user._id, 'admin')} className="bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded hover:bg-purple-700 transition">
                        Dar Admin
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PanelAdmin;