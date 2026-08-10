import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE, authFetch } from '../lib/api';

const PanelAdmin = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [mensaje, setMensaje] = useState({
    texto: '',
    tipo: '',
  });

  const navigate = useNavigate();

  const cargarUsuarios = useCallback(async () => {
    try {
      const respuesta = await authFetch(
        `${API_BASE}/usuarios`
      );

      if (!respuesta.ok) {
        throw new Error(
          'No se pudieron obtener los usuarios'
        );
      }

      const datos = await respuesta.json();

      setUsuarios(
        Array.isArray(datos) ? datos : []
      );
    } catch {
      setMensaje({
        texto: 'Error al cargar la lista de usuarios',
        tipo: 'error',
      });
    }
  }, []);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const cambiarRol = async (
    usuarioId,
    nuevoRol
  ) => {
    try {
      setMensaje({
        texto: 'Actualizando rol...',
        tipo: 'info',
      });

      const respuesta = await authFetch(
        `${API_BASE}/usuarios/rol`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            usuarioId,
            nuevoRol,
          }),
        }
      );

      if (respuesta.ok) {
        setMensaje({
          texto: '¡Rol actualizado con éxito!',
          tipo: 'exito',
        });

        await cargarUsuarios();

        setTimeout(() => {
          setMensaje({
            texto: '',
            tipo: '',
          });
        }, 3000);
      } else {
        const datos = await respuesta
          .json()
          .catch(() => null);

        setMensaje({
          texto:
            datos?.error ||
            'Hubo un problema al actualizar',
          tipo: 'error',
        });
      }
    } catch {
      setMensaje({
        texto: 'Error de conexión con el servidor',
        tipo: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">
              Panel de Administración
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Gestión de usuarios y permisos de la plataforma.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-bold text-blue-600 hover:underline"
          >
            Volver al Inicio
          </button>
        </div>

        {mensaje.texto && (
          <div
            className={`mb-6 rounded-lg border p-4 text-center font-bold ${
              mensaje.tipo === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : mensaje.tipo === 'exito'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-blue-200 bg-blue-50 text-blue-700'
            }`}
          >
            {mensaje.texto}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-gray-900 text-sm uppercase tracking-wider text-white">
                  <th className="p-4 font-bold">
                    Nombre
                  </th>

                  <th className="p-4 font-bold">
                    Correo
                  </th>

                  <th className="p-4 font-bold">
                    Empresa
                  </th>

                  <th className="p-4 text-center font-bold">
                    Rol Actual
                  </th>

                  <th className="p-4 text-center font-bold">
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {usuarios.length > 0 ? (
                  usuarios.map((user) => (
                    <tr
                      key={user._id}
                      className="transition-colors hover:bg-gray-50"
                    >
                      <td className="p-4 font-bold text-gray-900">
                        {user.nombre}
                      </td>

                      <td className="p-4 text-gray-600">
                        {user.email}
                      </td>

                      <td className="p-4 text-gray-600">
                        {user.empresa || '-'}
                      </td>

                      <td className="p-4 text-center">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                            user.rol === 'admin'
                              ? 'bg-purple-100 text-purple-700'
                              : user.rol === 'maestro'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {user.rol}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap justify-center gap-2">
                          {user.rol !== 'alumno' && (
                            <button
                              type="button"
                              onClick={() =>
                                cambiarRol(
                                  user._id,
                                  'alumno'
                                )
                              }
                              className="rounded bg-gray-200 px-3 py-1 text-xs font-bold text-gray-700 transition hover:bg-gray-300"
                            >
                              Hacer Alumno
                            </button>
                          )}

                          {user.rol !== 'maestro' && (
                            <button
                              type="button"
                              onClick={() =>
                                cambiarRol(
                                  user._id,
                                  'maestro'
                                )
                              }
                              className="rounded bg-blue-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-blue-700"
                            >
                              Hacer Maestro
                            </button>
                          )}

                          {user.rol !== 'admin' && (
                            <button
                              type="button"
                              onClick={() =>
                                cambiarRol(
                                  user._id,
                                  'admin'
                                )
                              }
                              className="rounded bg-purple-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-purple-700"
                            >
                              Dar Admin
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="5"
                      className="p-10 text-center text-gray-500"
                    >
                      No hay usuarios para mostrar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PanelAdmin;