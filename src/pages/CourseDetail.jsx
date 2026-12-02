import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';

const CourseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [curso, setCurso] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesandoPago, setProcesandoPago] = useState(false);

  // 👇 Estados para el Sistema de Cupones 👇
  const [codigoInput, setCodigoInput] = useState('');
  const [cuponAplicado, setCuponAplicado] = useState(null);
  const [errorCupon, setErrorCupon] = useState('');
  
  const precioBase = Number.isFinite(curso?.price) ? curso.price : 0;

  useEffect(() => {
    const fetchCurso = async () => {
      try {
        const res = await apiFetch(`/api/cursos/${id}`);
        if (res.ok) setCurso(await res.json());
      } catch (error) { console.error("Error:", error); } finally { setCargando(false); }
    };
    fetchCurso();
  }, [id]);

  // Validar el código en el backend
  const handleValidarCupon = async () => {
    if (!codigoInput.trim()) return;
    setErrorCupon('');
    try {
      const res = await apiFetch('/api/cupones/validar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo: codigoInput })
      });
      const data = await res.json();
      if (res.ok) {
        setCuponAplicado(data);
      } else {
        setErrorCupon(data.error);
        setCuponAplicado(null);
      }
    } catch (error) {
      setErrorCupon("Error de conexión");
    }
  };

  const calcularPrecioFinal = () => {
    if (!cuponAplicado) return precioBase;
    const descuentoDinero = (precioBase * cuponAplicado.descuento) / 100;
    return Math.max(0, precioBase - descuentoDinero);
  };

  const handlePagoInteligente = async () => {
    if (!localStorage.getItem('token')) { navigate('/login'); return; }
    const precioFinal = calcularPrecioFinal();
    setProcesandoPago(true);

    try {
      // 1. Si el cupón hace que el curso sea gratis (100% OFF)
      if (precioFinal === 0) {
        const usuarioId = localStorage.getItem('usuarioId');
        if (!usuarioId) {
          navigate('/login');
          return;
        }

        // Inscribir directo
        const inscripcion = await apiFetch('/api/comprar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cursoId: curso._id, codigo: cuponAplicado?.codigo })
        });

        if (!inscripcion.ok) throw new Error('No se pudo completar la inscripción');
        // Registrar el uso del cupón en estadísticas
        if (cuponAplicado) {
          await apiFetch('/api/cupones/registrar-uso', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ codigo: cuponAplicado.codigo })
          });
        }

        // Llevar al aula
        window.location.href = `/clase/${curso._id}`;
        
      } else {
        // 2. Si hay que cobrar algo, usar Stripe con el precio ajustado
        const res = await apiFetch('/api/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cursoId: curso._id, codigo: cuponAplicado?.codigo })
        });
        const data = await res.json();
        
        if (data.url) {
           // Registramos el uso antes de saltar a Stripe
           if (cuponAplicado) {
              await apiFetch('/api/cupones/registrar-uso', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ codigo: cuponAplicado.codigo })
              });
           }
           window.location.href = data.url; 
        } else {
           alert("Error al conectar con la pasarela.");
           setProcesandoPago(false);
        }
      }
    } catch (error) {
      console.error("Error:", error);
      setProcesandoPago(false);
    }
  };

  const renderStars = () => (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} className="w-4 h-4 text-amber-400 fill-current" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
      ))}
    </div>
  );

  if (cargando) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><p>Cargando información corporativa...</p></div>;
  if (!curso) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><h2>Curso no encontrado</h2></div>;

  return (
    <div className="bg-gray-50 min-h-screen font-sans pb-12 relative overflow-hidden">
      
      {/* Patrón de fondo corporativo */}
      <div className="absolute inset-0 opacity-[0.02] bg-[url('https://www.transparenttextures.com/patterns/az-subtle.png')] z-0"></div>

      {/* 👇 BOTÓN FLOTANTE WHATSAPP RESTAURADO 👇 */}
      <a 
        href="https://wa.me/5215555555555?text=Hola,%20requiero%20asistencia%20técnica%20con%20la%20plataforma." 
        target="_blank" 
        rel="noopener noreferrer"
        className="fixed bottom-8 right-8 z-50 flex items-center gap-3 bg-white border-2 border-emerald-500 text-emerald-700 px-6 py-3.5 rounded-xl shadow-2xl hover:bg-emerald-50 transition-all font-bold text-lg"
      >
        <svg className="w-7 h-7 text-emerald-500 fill-current" viewBox="0 0 24 24">
          <path d="M12.031 0C5.385 0 0 5.388 0 12.035c0 2.12.553 4.184 1.604 6.008L.511 24l6.113-1.603a11.96 11.96 0 005.407 1.288c6.645 0 12.03-5.388 12.03-12.035C24.062 5.388 18.677 0 12.031 0zm.002 21.684c-1.782 0-3.528-.479-5.06-1.385l-.363-.214-3.765.987.998-3.668-.235-.373A9.972 9.972 0 012.033 12.03c0-5.513 4.488-10.003 10.003-10.003 5.515 0 10.003 4.49 10.003 10.003 0 5.514-4.488 10.003-10.003 10.003zm5.492-7.513c-.302-.15-1.783-.881-2.059-.982-.277-.101-.478-.151-.68.151-.201.302-.782.982-.958 1.183-.176.201-.353.226-.655.075-1.29-.636-2.525-1.527-3.415-2.614-.23-.28-.026-.432.124-.582.136-.135.302-.353.453-.529.151-.176.201-.302.302-.503.101-.201.05-.378-.025-.529-.076-.151-.681-1.642-.932-2.247-.245-.59-.494-.51-.68-.52-.176-.008-.378-.008-.579-.008a1.12 1.12 0 00-.806.378c-.277.302-1.058 1.033-1.058 2.518 0 1.485 1.083 2.92 1.234 3.12.151.201 2.123 3.243 5.141 4.545 1.233.533 2.058.694 2.802.83.655.12 1.547-.114 2.123-.623.579-.508.68-1.18.68-1.558 0-.176-.076-.302-.378-.452z"/>
        </svg>
        Recibir ayuda técnica
      </a>

      {/* 👇 SECCIÓN SUPERIOR HERO CENTRALIZADA 👇 */}
      <div className="bg-gray-900 text-white py-20 lg:py-28 border-b border-gray-800 relative overflow-hidden z-10">
        
        {/* Patrón de fondo sutil para textura */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/az-subtle.png')] z-0"></div>
        
        <div className="max-w-5xl mx-auto px-6 text-center flex flex-col items-center relative z-10">
          
          <span className="text-blue-400 font-bold tracking-wider uppercase text-xs mb-8 block bg-blue-950 px-4 py-1.5 rounded-md border border-blue-800">
            {curso.category || 'Categoría Académica'}
          </span>
          
          {/* 👇 CARCASA DE IMAGEN DE PORTADA PROFESIONAL 👇 */}
          <div className="w-full max-w-sm h-64 bg-gray-800 rounded-3xl mb-12 flex items-center justify-center p-6 shadow-2xl border-4 border-gray-700 relative overflow-hidden">
             <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/black-linen.png')]"></div>
             <svg className="w-24 h-24 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
             <div className="absolute bottom-4 left-4 right-4 text-center">
                <span className="bg-blue-600 px-3 py-1 rounded-full font-bold text-xs uppercase tracking-widest border border-blue-500 shadow-lg">GOCAC Academy</span>
             </div>
          </div>
          
          <h1 className="text-4xl lg:text-6xl font-extrabold mb-8 leading-tight tracking-tight">
            {curso.title}
          </h1>
          
          <p className="text-xl text-gray-300 mb-10 max-w-3xl leading-relaxed">
            {curso.description || 'Domina competencias avanzadas bajo la guía de expertos de la industria. Un programa estructurado para resultados profesionales inmediatos.'}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center gap-8 text-sm font-medium mb-12 bg-gray-800/60 p-5 rounded-2xl border border-gray-700/70 w-fit shadow-inner">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-2xl text-white">4.9</span>
              {renderStars()}
              <span className="text-gray-400 font-normal ml-1 text-xs">(3,245 valoraciones)</span>
            </div>
            <div className="text-gray-300 flex items-center gap-3">
              <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
              </svg>
              12,450 profesionales inscritos
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-sm font-semibold">
            <span className="bg-gray-800 px-5 py-2 rounded-lg border border-gray-700">
              Instructor: {curso.partnerName || 'GOCAC Academics'}
            </span>
            <span className="bg-blue-950 text-blue-300 px-5 py-2 rounded-lg border border-blue-800">
              Modalidad: 100% Remota
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20 flex flex-col lg:flex-row gap-16 relative z-10">
        
        {/* COLUMNA PRINCIPAL (Apilada) */}
        <div className="w-full space-y-20">
          
          {/* 👇 SECCIÓN DE GAFETE VIP / CUPONES PROFESIONALES (NUEVA ESTÉTICA) 👇 */}
          <section className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden">
             
             {/* Indicador de Gafete */}
             <div className="absolute top-10 right-10 flex items-center gap-3 bg-emerald-50 text-emerald-600 font-extrabold text-sm px-5 py-2 rounded-full border border-emerald-100 shadow-sm">
                 <svg className="w-5 h-5 text-emerald-500 fill-current" viewBox="0 0 20 20">
                     <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path>
                 </svg>
                 Acceso Verificado
             </div>

             <div className="flex flex-col md:flex-row gap-10 items-center mb-10">
                <div className="shrink-0 w-24 h-24 bg-blue-600 rounded-3xl flex items-center justify-center text-white text-4xl shadow-lg border-4 border-white ring-2 ring-gray-100">
                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
                </div>
                <div>
                   <h2 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">Gafete VIP de Inscripción</h2>
                   <p className="text-gray-600 leading-relaxed text-base max-w-xl">
                      Si posees un código corporativo o de beneficio, ingrésalo a continuación para acreditar tu acceso. En caso de pago directo, este panel procesará tu transacción de forma encriptada.
                   </p>
                </div>
             </div>

             <div className="bg-gray-50 p-8 rounded-2xl border border-gray-100 mb-10 flex flex-col sm:flex-row items-center justify-between gap-8">
                <div className="text-center sm:text-left">
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-widest mb-2.5">Estado de Inversión</label>
                    <div className="text-5xl font-extrabold text-gray-950 tracking-tight flex items-baseline gap-2 justify-center sm:justify-start">
                        ${calcularPrecioFinal()} <span className="text-base font-bold text-gray-400 uppercase tracking-wide">MXN</span>
                        {cuponAplicado && <span className="text-xl text-gray-400 font-medium line-through ml-3">${precioBase}</span>}
                    </div>
                </div>

                <div className="w-full sm:w-auto flex flex-col items-center sm:items-end gap-5">
                    
                    {/* Input de cupón profesional */}
                    <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-2 rounded-xl border border-gray-200 shadow-inner w-full sm:w-80">
                      <input 
                        type="text" 
                        value={codigoInput}
                        onChange={(e) => setCodigoInput(e.target.value)}
                        placeholder="Código de beneficio (Ej. B2B)" 
                        className="w-full sm:flex-1 px-3 py-2 border-0 rounded-lg text-sm focus:ring-0 outline-none uppercase font-bold text-gray-700 tracking-wider"
                        disabled={cuponAplicado !== null}
                      />
                      {!cuponAplicado ? (
                        <button onClick={handleValidarCupon} className="w-full sm:w-auto bg-gray-950 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 transition-colors shadow-sm">
                          Validar
                        </button>
                      ) : (
                        <button onClick={() => { setCuponAplicado(null); setCodigoInput(''); }} className="w-full sm:w-auto bg-red-50 text-red-600 px-5 py-2 rounded-lg text-sm font-bold border border-red-100 hover:bg-red-100 transition-colors shadow-sm">
                          Remover
                        </button>
                      )}
                    </div>
                    
                    {errorCupon && <p className="text-red-500 text-xs font-bold -mt-2">{errorCupon}</p>}
                    {cuponAplicado && (
                      <span className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-100">
                        <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                        Bonificación del {cuponAplicado.descuento}% activada
                      </span>
                    )}
                </div>
             </div>

             <button 
                onClick={handlePagoInteligente}
                disabled={procesandoPago}
                className={`w-full font-bold py-5 rounded-2xl shadow-lg transition-all text-white flex items-center justify-center gap-2.5 text-lg ${procesandoPago ? 'bg-gray-400 cursor-not-allowed' : (calcularPrecioFinal() === 0 ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700')} hover:-translate-y-0.5`}
              >
                {procesandoPago && <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v2m0 12v2m8-8h-2M6 8h-2m2.828 2.828l-1.414 1.414m12.728 0l-1.414-1.414M6.828 6.828L5.414 5.414m12.728 12.728l-1.414-1.414"/></svg>}
                {procesandoPago ? 'Procesando validación...' : (calcularPrecioFinal() === 0 ? 'Acreditar mi inscripción (100% OFF)' : 'Proceder al pago seguro')}
              </button>
          </section>

          {/* Temario del curso */}
          <section>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-8 tracking-tight">Estructura Académica</h2>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {curso.modulos && curso.modulos.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {curso.modulos.map((modulo, idx) => (
                    <div key={idx} className="p-8 hover:bg-gray-50/50 transition-colors">
                      <h4 className="font-bold text-gray-900 text-lg mb-5">{modulo.titulo}</h4>
                      <ul className="space-y-4">
                        {modulo.clases && modulo.clases.length > 0 ? (
                          modulo.clases.map((clase, cIdx) => (
                            <li key={cIdx} className="flex items-start gap-4 text-gray-700">
                              <div className="mt-1 shrink-0">
                                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                </svg>
                              </div>
                              <span className="font-medium text-base text-gray-800">{clase.titulo}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-sm text-gray-400 italic">Unidades de enseñanza próximamente.</li>
                        )}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-gray-500">
                  <p className="font-medium">El desglose detallado se publicará en breve.</p>
                </div>
              )}
            </div>
          </section>

          {/* Sobre el Instructor */}
          <section>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-8 tracking-tight">Cuerpo Académico</h2>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row gap-8 items-start">
              <div className="relative shrink-0 mx-auto md:mx-0">
                <div className="w-24 h-24 bg-gray-900 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-md border-4 border-white ring-2 ring-gray-100 overflow-hidden">
                   {(curso.partnerName || 'G').charAt(0)}
                </div>
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-md border border-gray-100">
                  <svg className="w-7 h-7 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              <div className="text-center md:text-left">
                <h3 className="text-2xl font-bold text-gray-900 mb-1">{curso.partnerName || 'Cuerpo Académico GOCAC'}</h3>
                <p className="text-blue-700 font-semibold text-sm mb-4">Líder Académico y Profesional en la Industria</p>
                <p className="text-gray-600 leading-relaxed text-base">
                  Nuestro equipo está conformado por profesionales con más de 10 años de experiencia comprobable en el sector corporativo. Su metodología pedagógica se basa en la práctica constante y la asimilación de conocimientos aplicables a escenarios del mundo real.
                </p>
              </div>
            </div>
          </section>

          {/* Reseñas */}
          <section>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-8 tracking-tight">Valoraciones Verificadas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { nombre: "Javier Montero", cargo: "Analista de Negocios @ FinServ Corp", texto: "La estructura académica del programa es excepcional. La profundidad técnica me permitió optimizar procesos internos de inmediato. Una inversión directa en crecimiento profesional." },
                { nombre: "Laura Garrido", cargo: "Desarrolladora Web @ InnovationLab", texto: "Contenido altamente actualizado y una metodología práctica que garantiza la asimilación de conceptos complejos. El soporte del cuerpo académico aporta un valor incalculable." }
              ].map((resena, i) => (
                <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-between hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                  <div>
                    <div className="flex text-amber-400 text-sm mb-4">{renderStars()}</div>
                    <p className="text-gray-700 text-base mb-6 leading-relaxed font-medium">"{resena.texto}"</p>
                  </div>
                  <div className="flex items-center gap-3 border-t border-gray-100 pt-4">
                    <div className="w-10 h-10 bg-gray-100 text-gray-700 rounded-full flex items-center justify-center font-bold border border-gray-200">
                      {resena.nombre.charAt(0)}
                    </div>
                    <div>
                      <p className="text-gray-950 font-bold text-sm">{resena.nombre}</p>
                      <p className="text-gray-500 text-xs mt-0.5">{resena.cargo}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>

      {/* ESPECIALIZACIONES SUGERIDAS (Stacks) */}
      <div className="bg-white border-t border-gray-200 py-20 mt-8 relative overflow-hidden">
        {/* Patrón de fondo corporativo */}
        <div className="absolute inset-0 opacity-[0.02] bg-[url('https://www.transparenttextures.com/patterns/az-subtle.png')] z-0"></div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-10 tracking-tight">Especializaciones Académicas Relacionadas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
            {[
              { titulo: "Habilidades Gerenciales B2B", cat: "Negocios & Management", precio: "$499 MXN" },
              { titulo: "Dominando la Lógica de Programación", cat: "Ingeniería de Software", precio: "$499 MXN" },
              { titulo: "Comunicación Corporativa Efectiva", cat: "Desarrollo Personal", precio: "$499 MXN" }
            ].map((sim, i) => (
              <div key={i} className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 bg-white cursor-pointer flex flex-col h-full hover:border-blue-100">
                <div className="h-40 bg-gray-100 border-b border-gray-100 flex items-center justify-center relative overflow-hidden">
                   <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                   <div className="absolute inset-0 bg-gray-900/0 hover:bg-gray-900/5 transition-colors"></div>
                </div>
                <div className="p-7 flex flex-col flex-1">
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-2.5 block">{sim.cat}</span>
                  <h3 className="font-bold text-gray-950 text-xl mb-4 leading-tight group-hover:text-blue-600 transition-colors flex-grow">{sim.titulo}</h3>
                  <div className="mt-auto pt-5 flex items-center justify-between border-t border-gray-100">
                    <div className="flex items-center gap-1.5">{renderStars()}</div>
                    <span className="font-extrabold text-gray-900 tracking-tight text-lg">{sim.precio}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};

export default CourseDetail;