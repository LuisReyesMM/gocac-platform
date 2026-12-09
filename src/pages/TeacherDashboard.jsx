import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const [cursos, setCursos] = useState([]);
  const [cupones, setCupones] = useState([]);
  const [vistaActual, setVistaActual] = useState('lista'); 
  const [cargando, setCargando] = useState(false);
  const [cursoEditando, setCursoEditando] = useState(null);
  const [notificacion, setNotificacion] = useState({ mostrar: false, mensaje: '', tipo: '' });

  // Agregamos image, price y type para que la tarjeta del curso se vea perfecta
  const [nuevoCurso, setNuevoCurso] = useState({
    title: '', description: '', category: '', image: '', price: '', type: 'Curso Online', partnerName: localStorage.getItem('nombreUsuario') || 'Instructor GOCAC'
  });

  const [nuevoCupon, setNuevoCupon] = useState({ codigo: '', descuento: '' });

  useEffect(() => {
    // Candado de seguridad: Solo maestros y admins pueden estar aquí
    const rol = localStorage.getItem('rolUsuario');
    if (rol !== 'admin' && rol !== 'maestro') {
      navigate('/');
    } else {
      cargarCursos();
      cargarCupones();
    }
  }, [navigate]);

  const mostrarNotificacion = (mensaje, tipo = 'exito') => {
    setNotificacion({ mostrar: true, mensaje, tipo });
    setTimeout(() => setNotificacion({ mostrar: false, mensaje: '', tipo: '' }), 4000);
  };

  const cargarCursos = async () => {
    try {
      const res = await apiFetch('/api/instructor/cursos');
      if (res.ok) setCursos(await res.json());
    } catch (error) { console.error("Error al cargar cursos:", error); }
  };

  const cargarCupones = async () => {
    try {
      const res = await apiFetch('/api/cupones');
      if (res.ok) setCupones(await res.json());
    } catch (error) { console.error("Error al cargar cupones:", error); }
  };

  const handleCrearCupon = async (e) => {
    e.preventDefault();
    setCargando(true);
    try {
      const res = await apiFetch('/api/cupones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: nuevoCupon.codigo.toUpperCase(), descuento: Number(nuevoCupon.descuento) }) 
      });
      if (res.ok) {
        setNuevoCupon({ codigo: '', descuento: '' });
        cargarCupones();
        mostrarNotificacion("Cupón generado corporativamente");
      } else {
        mostrarNotificacion("Error: El código ya existe", "error");
      }
    } catch {
      mostrarNotificacion("Error de conexión", "error");
    } finally {
      setCargando(false);
    }
  };


const handleCrearCurso = async (e) => {
  e.preventDefault();
  setCargando(true);

  try {
    const precio = Number(nuevoCurso.price);

    if (
      String(nuevoCurso.price).trim() === '' ||
      !Number.isFinite(precio) ||
      precio < 0
    ) {
      throw new Error('Ingresa un precio válido');
    }

    const res = await apiFetch('/api/cursos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...nuevoCurso,
        price: precio,
        modulos: []
      })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'No se pudo crear el curso');
    }

    setNuevoCurso({
      title: '',
      description: '',
      category: '',
      image: '',
      price: '',
      type: 'Curso Online',
      partnerName:
        localStorage.getItem('nombreUsuario') ||
        'Instructor GOCAC'
    });

    cargarCursos();

    // Abrir directamente el editor del curso recién creado
    abrirEditor(data);

    mostrarNotificacion('Curso creado con éxito');

  } catch (error) {
    mostrarNotificacion(error.message, 'error');
  } finally {
    setCargando(false);
  }
};


  const abrirEditor = (curso) => {
    setCursoEditando(curso.modulos ? curso : { ...curso, modulos: [] });
    setVistaActual('editar');
  };

  const agregarModulo = () => setCursoEditando({ ...cursoEditando, modulos: [...cursoEditando.modulos, { titulo: 'Nuevo Módulo', clases: [] }] });
  
  const agregarClase = (moduloIndex) => {
    const nuevosModulos = [...cursoEditando.modulos];
    // Se corrige "video" por "videoId" para que funcione con el reproductor
    nuevosModulos[moduloIndex].clases.push({ titulo: 'Nueva Clase', videoId: '', duracion: '10:00' });
    setCursoEditando({ ...cursoEditando, modulos: nuevosModulos });
  };
  
  const actualizarModulo = (moduloIndex, valor) => {
    const nuevosModulos = [...cursoEditando.modulos];
    nuevosModulos[moduloIndex].titulo = valor;
    setCursoEditando({ ...cursoEditando, modulos: nuevosModulos });
  };
  
  const actualizarClase = (moduloIndex, claseIndex, campo, valor) => {
    const nuevosModulos = [...cursoEditando.modulos];
    nuevosModulos[moduloIndex].clases[claseIndex][campo] = valor;
    setCursoEditando({ ...cursoEditando, modulos: nuevosModulos });
  };
  
  const eliminarClase = (moduloIndex, claseIndex) => {
    const nuevosModulos = [...cursoEditando.modulos];
    nuevosModulos[moduloIndex].clases.splice(claseIndex, 1);
    setCursoEditando({ ...cursoEditando, modulos: nuevosModulos });
  };


const guardarTemario = async () => {
  setCargando(true);

  try {
    const precio = Number(cursoEditando.price);

    if (
      String(cursoEditando.price ?? '').trim() === '' ||
      !Number.isFinite(precio) ||
      precio < 0
    ) {
      throw new Error('Ingresa un precio válido');
    }

    if (
      !cursoEditando.title?.trim() ||
      !cursoEditando.image?.trim() ||
      !cursoEditando.partnerName?.trim() ||
      !cursoEditando.type?.trim()
    ) {
      throw new Error('Completa los campos obligatorios');
    }

    const portada = new URL(cursoEditando.image.trim());

    if (portada.protocol !== 'https:') {
      throw new Error('La portada debe utilizar una URL HTTPS');
    }

    const res = await apiFetch(
      `/api/cursos/${cursoEditando._id}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...cursoEditando,
          price: precio,
          image: portada.href
        })
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error || 'No se pudieron guardar los cambios'
      );
    }

    setVistaActual('lista');
    cargarCursos();

    mostrarNotificacion(
      'Información y temario guardados correctamente'
    );

  } catch (error) {
    mostrarNotificacion(error.message, 'error');
  } finally {
    setCargando(false);
  }
};


  return (
    <div className="flex h-screen bg-gray-100 font-sans relative overflow-hidden">
      
      {/* Toast Notificación */}
      <div className={`fixed top-6 right-6 z-50 transition-all duration-500 transform ${notificacion.mostrar ? 'translate-y-0 opacity-100' : '-translate-y-12 opacity-0 pointer-events-none'}`}>
        <div className={`pl-4 pr-6 py-4 rounded-xl shadow-lg border flex items-center gap-3 bg-gray-950 border-gray-800 text-white`}>
          <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl ${notificacion.tipo === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
          {notificacion.tipo === 'error' ? (
             <svg className="w-5 h-5 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          ) : (
            <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
          )}
          <p className="font-bold text-sm tracking-tight text-gray-100">{notificacion.mensaje}</p>
        </div>
      </div>

      <aside className="w-64 bg-gray-900 text-white flex flex-col hidden md:flex shrink-0 z-20">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-2xl font-extrabold tracking-widest text-blue-500">GOCAC</h2>
          <p className="text-xs text-gray-400 font-medium tracking-wider mt-1 uppercase">Teacher Dashboard</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button onClick={() => setVistaActual('lista')} className={`w-full text-left px-4 py-3 rounded-lg font-medium transition-colors ${vistaActual === 'lista' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
            📚 Mis Cursos
          </button>
          <button onClick={() => setVistaActual('crear')} className={`w-full text-left px-4 py-3 rounded-lg font-medium transition-colors ${vistaActual === 'crear' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
            ➕ Crear Nuevo Curso
          </button>
          <button onClick={() => setVistaActual('cupones')} className={`w-full text-left px-4 py-3 rounded-lg font-medium transition-colors ${vistaActual === 'cupones' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
            🎟️ Gestión de Cupones
          </button>
        </nav>
        <div className="p-4 border-t border-gray-800">
          <Link to="/" className="text-sm text-gray-400 hover:text-white flex items-center gap-2 transition-colors">
            {'<'} Volver a la plataforma
          </Link>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-gray-50 p-8">
        
        <header className="mb-8 flex justify-between items-center pb-6 border-b border-gray-200">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            {vistaActual === 'lista' && 'Panel de Control de Cursos'}
            {vistaActual === 'crear' && 'Diseñador de Cursos'}
            {vistaActual === 'editar' && 'Editor de Temario'}
            {vistaActual === 'cupones' && 'Marketing y Descuentos'}
          </h1>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-full shadow-sm border border-gray-100">
            <span className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
              {localStorage.getItem('nombreUsuario') ? localStorage.getItem('nombreUsuario').charAt(0) : 'A'}
            </span>
            <span className="text-sm font-bold text-gray-700">{localStorage.getItem('nombreUsuario') || 'Admin'}</span>
          </div>
        </header>

        {/* VISTA 1: LISTA DE CURSOS */}
        {vistaActual === 'lista' && (
           <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
           <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
             <h3 className="font-bold text-gray-800 text-lg">Tus cursos publicados</h3>
             <button onClick={() => setVistaActual('crear')} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-sm">
               + Nuevo Curso
             </button>
           </div>
           
           <div className="overflow-x-auto">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="bg-gray-50 text-gray-500 text-sm uppercase tracking-wider">
                   <th className="p-4 font-bold border-b border-gray-100">Título del Curso</th>
                   <th className="p-4 font-bold border-b border-gray-100">Categoría</th>
                   <th className="p-4 font-bold border-b border-gray-100 text-center">Acciones</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                 {cursos.length === 0 ? (
                   <tr><td colSpan="3" className="p-8 text-center text-gray-500">Aún no tienes cursos creados.</td></tr>
                 ) : (
                   cursos.map(curso => (
                     <tr key={curso._id} className="hover:bg-gray-50 transition-colors">
                       <td className="p-4 font-medium text-gray-900">{curso.title}</td>
                       <td className="p-4"><span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-md border border-blue-100">{curso.category || 'General'}</span></td>
                       <td className="p-4 flex justify-center gap-2">
                          <Link to={`/curso/${curso._id}`} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded transition-colors">Ver Página</Link>
                          <button onClick={() => abrirEditor(curso)} className="px-3 py-1.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 text-xs font-bold rounded transition-colors">Editar Temario</button>
                       </td>
                     </tr>
                   ))
                 )}
               </tbody>
             </table>
           </div>
         </div>
        )}

        {/* VISTA 2: CREAR CURSO */}
        {vistaActual === 'crear' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 max-w-4xl">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50">
              <h3 className="font-bold text-gray-800 text-lg">Información Básica del Curso</h3>
            </div>
            <form onSubmit={handleCrearCurso} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Título del Curso</label>
                  <input name="title" value={nuevoCurso.title} onChange={(e) => setNuevoCurso({...nuevoCurso, title: e.target.value})} required className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Ej. Máster en React" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Precio (MXN)</label>
                  <input type="number" name="price" value={nuevoCurso.price} onChange={(e) => setNuevoCurso({...nuevoCurso, price: e.target.value})} required className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Ej. 1500" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Categoría</label>
                  <input name="category" value={nuevoCurso.category} onChange={(e) => setNuevoCurso({...nuevoCurso, category: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Ej. Programación" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">URL de la Imagen de Portada</label>
                  <input name="image" value={nuevoCurso.image} onChange={(e) => setNuevoCurso({...nuevoCurso, image: e.target.value})} required className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="https://dominio.com/foto.jpg" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Descripción del curso</label>
                <textarea name="description" value={nuevoCurso.description} onChange={(e) => setNuevoCurso({...nuevoCurso, description: e.target.value})} rows="3" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="¿Qué aprenderán los alumnos en este curso?"></textarea>
              </div>

              <div className="pt-4 border-t flex justify-end gap-3">
                <button type="button" onClick={() => setVistaActual('lista')} className="px-6 py-2 border rounded-lg hover:bg-gray-50 font-bold text-gray-700">Cancelar</button>
                <button type="submit" disabled={cargando} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700">Guardar e Ir al Temario</button>
              </div>
            </form>
          </div>
        )}

        {/* VISTA 3: EDITOR DE TEMARIO */}
        {vistaActual === 'editar' && cursoEditando && (
          <div className="max-w-5xl space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center sticky top-0 z-10">
               <div>
                 <p className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-1">Editando Contenido:</p>
                 <h2 className="text-2xl font-bold text-gray-900">{cursoEditando.title}</h2>
               </div>
               <div className="flex gap-3 shrink-0">
                 <button onClick={() => setVistaActual('lista')} className="px-5 py-2 border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50">Cancelar</button>
                 <button onClick={guardarTemario} disabled={cargando} className={`px-6 py-2 text-white font-bold rounded-lg shadow-md transition-all flex items-center gap-2 ${cargando ? 'bg-gray-400' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                    <svg className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {cargando ? (
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v2m0 12v2m8-8h-2M6 8h-2m2.828 2.828l-1.414 1.414m12.728 0l-1.414-1.414M6.828 6.828L5.414 5.414m12.728 12.728l-1.414-1.414"/>
                        ) : (
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                        )}
                    </svg>
                   {cargando ? 'Guardando...' : 'Guardar Todo'}
                 </button>
               </div>
            </div>


<section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
  <h3 className="text-lg font-bold text-gray-900 mb-5">
    Información básica del curso
  </h3>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
    {[
      { key: 'title', label: 'Título del curso' },
      { key: 'category', label: 'Categoría' },
      { key: 'price', label: 'Precio (MXN)', type: 'number' },
      { key: 'image', label: 'URL de la portada', type: 'url' },
      { key: 'partnerName', label: 'Instructor o institución' },
      { key: 'type', label: 'Modalidad' }
    ].map(({ key, label, type }) => (
      <label key={key} className="block">
        <span className="text-sm font-semibold text-gray-700">
          {label}
        </span>

        <input
          type={type || 'text'}
          min={key === 'price' ? 0 : undefined}
          step={key === 'price' ? '0.01' : undefined}
          value={cursoEditando[key] ?? ''}
          onChange={(e) =>
            setCursoEditando(prev => ({
              ...prev,
              [key]: e.target.value
            }))
          }
          className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </label>
    ))}

    <label className="block md:col-span-2">
      <span className="text-sm font-semibold text-gray-700">
        Descripción
      </span>

      <textarea
        rows={4}
        value={cursoEditando.description || ''}
        onChange={(e) =>
          setCursoEditando(prev => ({
            ...prev,
            description: e.target.value
          }))
        }
        className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
      />
    </label>
  </div>
</section>


            <div className="space-y-6">
              {cursoEditando.modulos.map((modulo, indexModulo) => (
                <div key={indexModulo} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  
                  <div className="bg-gray-800 p-4 flex items-center gap-4">
                    <span className="text-gray-400 font-bold text-sm">Módulo {indexModulo + 1}</span>
                    <input 
                      type="text" 
                      value={modulo.titulo} 
                      onChange={(e) => actualizarModulo(indexModulo, e.target.value)}
                      className="bg-transparent text-white font-bold text-lg outline-none border-b border-gray-600 focus:border-blue-400 w-1/2 pb-1"
                      placeholder="Nombre del módulo"
                    />
                  </div>

                  <div className="p-6 bg-gray-50/50">
                    <div className="space-y-4 mb-6">
                      {modulo.clases.length === 0 ? (
                        <p className="text-sm text-gray-500 italic text-center py-4">No hay clases en este módulo aún.</p>
                      ) : (
                        modulo.clases.map((clase, indexClase) => (
                          <div key={indexClase} className="bg-white border border-gray-100 rounded-lg p-4 flex flex-col md:flex-row gap-6 items-start md:items-center shadow-sm relative group">
                            
                            <button 
                              onClick={() => eliminarClase(indexModulo, indexClase)}
                              className="absolute -top-2.5 -right-2.5 bg-white hover:bg-red-500 text-red-600 hover:text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors opacity-0 group-hover:opacity-100 shadow-lg border border-gray-200"
                              title="Eliminar clase"
                            >
                              ✕
                            </button>

                            <div className="w-full md:w-2/5">
                              <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Título de la Clase</label>
                              <input 
                                type="text" 
                                value={clase.titulo} 
                                onChange={(e) => actualizarClase(indexModulo, indexClase, 'titulo', e.target.value)}
                                className="w-full border-b border-gray-200 focus:border-blue-500 outline-none pb-1 font-medium text-gray-800 text-sm"
                                placeholder="Ej. ¿Qué es React?"
                              />
                            </div>
                            
                            <div className="w-full md:w-3/5 flex gap-4">
                              <div className="flex-1">
                                <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Video de YouTube o Vimeo</label>
                                <input 
                                  type="text" 
                                  value={clase.videoId || ''} 
                                  onChange={(e) => actualizarClase(indexModulo, indexClase, 'videoId', e.target.value)}
                                  className="w-full border-b border-gray-200 focus:border-blue-500 outline-none pb-1 text-blue-600 text-sm font-mono"
                                  placeholder="URL o ID del video"
                                />
                              </div>
                              <div className="w-24 shrink-0">
                                <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Minutos</label>
                                <input 
                                  type="text" 
                                  value={clase.duracion || ''} 
                                  onChange={(e) => actualizarClase(indexModulo, indexClase, 'duracion', e.target.value)}
                                  className="w-full border-b border-gray-200 focus:border-blue-500 outline-none pb-1 text-gray-700 text-sm"
                                  placeholder="Ej: 15:30"
                                />
                              </div>
                            </div>

                          </div>
                        ))
                      )}
                    </div>
                    
                    <button 
                      onClick={() => agregarClase(indexModulo)}
                      className="text-blue-600 font-bold text-sm flex items-center gap-2 hover:text-blue-800 transition-colors bg-blue-50 px-4 py-2.5 rounded-xl border border-blue-100 w-full md:w-auto"
                    >
                      + Agregar nueva clase
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button 
              onClick={agregarModulo}
              className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 font-bold hover:bg-white hover:border-blue-400 hover:text-blue-600 transition-all text-lg"
            >
              + Añadir Nuevo Módulo de Enseñanza
            </button>
            
          </div>
        )}

        {/* VISTA 4: GESTIÓN DE CUPONES */}
        {vistaActual === 'cupones' && (
          <div className="space-y-8 max-w-5xl">
            
            {/* Formulario de Creación */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h3 className="font-bold text-gray-800 text-lg">Generar Nuevo Cupón</h3>
              </div>
              <form onSubmit={handleCrearCupon} className="p-6 flex flex-col md:flex-row gap-6 items-end">
                <div className="w-full md:w-1/2">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Código Alfanumérico</label>
                  <input 
                    required value={nuevoCupon.codigo} onChange={(e) => setNuevoCupon({...nuevoCupon, codigo: e.target.value})} 
                    placeholder="Ej. B2B-EMPRESA-100"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none uppercase" 
                  />
                </div>
                <div className="w-full md:w-1/4">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Porcentaje de Descuento (%)</label>
                  <input 
                    type="number" min="1" max="100" required value={nuevoCupon.descuento} onChange={(e) => setNuevoCupon({...nuevoCupon, descuento: e.target.value})} 
                    placeholder="Ej. 100"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                  />
                </div>
                <button type="submit" disabled={cargando} className="w-full md:w-1/4 px-6 py-3 bg-gray-900 text-white rounded-lg font-bold hover:bg-gray-800 shadow-md">
                  Crear Cupón
                </button>
              </form>
            </div>

            {/* Tabla de Cupones Activos */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h3 className="font-bold text-gray-800 text-lg">Métricas de Códigos Activos</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                      <th className="p-4 font-bold border-b border-gray-100">Código</th>
                      <th className="p-4 font-bold border-b border-gray-100">Descuento</th>
                      <th className="p-4 font-bold border-b border-gray-100">Usos Registrados</th>
                      <th className="p-4 font-bold border-b border-gray-100 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {cupones.length === 0 ? (
                      <tr><td colSpan="4" className="p-8 text-center text-gray-500">No hay campañas activas.</td></tr>
                    ) : (
                      cupones.map(cupon => (
                        <tr key={cupon._id} className="hover:bg-gray-50 transition-colors">
                          <td className="p-4 font-extrabold text-blue-700 tracking-wider">{cupon.codigo}</td>
                          <td className="p-4 font-bold text-gray-900">{cupon.descuento}% OFF</td>
                          <td className="p-4 font-medium text-gray-600">{cupon.usos} canje(s)</td>
                          <td className="p-4 text-center">
                            <span className="bg-emerald-50 text-emerald-600 text-xs font-bold px-3 py-1 rounded-full border border-emerald-100">Activo</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
};

export default TeacherDashboard;