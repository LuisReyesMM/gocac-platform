
import { apiFetch } from '../api';
import React, {
  useState,
  useEffect,
  useRef
} from 'react';

import {
  useParams,
  Link,
  useNavigate
} from 'react-router-dom';

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  GraduationCap,
  PlayCircle,
  Monitor,
  ChevronDown,
  ShieldCheck,
  CreditCard,
  TicketPercent,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ImageOff,
  UserRound,
  X
} from 'lucide-react';

const money = (amount) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(amount);

const panelClass =
  'rounded-2xl border border-slate-200 bg-white shadow-sm';

async function request(path, options) {
  const response = await apiFetch(path, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || 'No fue posible completar la operación'
    );
  }

  return data;
}

// Mostrar solamente imágenes HTTPS
function CourseImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  let validImage = false;

  try {
    validImage = new URL(src).protocol === 'https:';
  } catch {
    validImage = false;
  }

  if (!validImage || failed) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-3 bg-slate-100 text-slate-400`}
      >
        <ImageOff size={38} strokeWidth={1.5} />

        <span className="text-xs">
          Portada no disponible
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
}

function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [curso, setCurso] = useState(null);
  const [relacionados, setRelacionados] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [errorCurso, setErrorCurso] = useState('');

  const [procesandoPago, setProcesandoPago] = useState(false);
  const [errorPago, setErrorPago] = useState('');

  const [demoMode, setDemoMode] = useState(false);
  const [configReady, setConfigReady] = useState(false);

  const [codigoInput, setCodigoInput] = useState('');
  const [cuponAplicado, setCuponAplicado] = useState(null);
  const [errorCupon, setErrorCupon] = useState('');
  const [validandoCupon, setValidandoCupon] = useState(false);

  const [modulosAbiertos, setModulosAbiertos] = useState([0]);

  const [acceso, setAcceso] = useState('checking');

  const checkoutKeyRef = useRef(null);
  const operationRef = useRef(false);

  const token = localStorage.getItem('token');
  const usuarioId = localStorage.getItem('usuarioId');
  const rol = localStorage.getItem('rolUsuario');

  const esAdmin = Boolean(token) && rol === 'admin';

  const precioValido =
    typeof curso?.price === 'number' &&
    Number.isFinite(curso.price) &&
    curso.price >= 0;

  const precioBase = precioValido ? curso.price : 0;

  const descuento = cuponAplicado?.descuento || 0;

  const centavos = Math.round(
    precioBase * 100 * (1 - descuento / 100)
  );

  const precioFinal = centavos / 100;

  const modulos = curso?.modulos || [];

  const totalClases = modulos.reduce(
    (total, modulo) =>
      total + (modulo.clases || []).length,
    0
  );

  // Consultar información real del curso
  useEffect(() => {
    const controller = new AbortController();

    setCargando(true);
    setCurso(null);
    setRelacionados([]);
    setErrorCurso('');
    setErrorPago('');
    setCuponAplicado(null);
    setCodigoInput('');
    setErrorCupon('');
    setModulosAbiertos([0]);
    checkoutKeyRef.current = null;

    async function cargarCurso() {
      try {
        const data = await request(
          `/api/cursos/${id}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        setCurso(data);

        // Mostrar únicamente cursos reales
        // de la misma categoría
        try {
          const catalogo = await request(
            '/api/cursos',
            { signal: controller.signal }
          );

          if (controller.signal.aborted) return;

          if (Array.isArray(catalogo)) {
            setRelacionados(
              catalogo.filter(item =>
                String(item._id) !== String(id) &&
                Boolean(data.category) &&
                item.category?.trim().toLowerCase() ===
                  data.category.trim().toLowerCase()
              ).slice(0, 3)
            );
          }
        } catch {
          // Los cursos relacionados son opcionales
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorCurso(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarCurso();

    return () => controller.abort();

  }, [id]);

  // Comprobar configuración de pagos
  useEffect(() => {
    const controller = new AbortController();

    request('/api/config', {
      signal: controller.signal
    })
      .then(data => {
        if (controller.signal.aborted) return;

        setDemoMode(data.demoMode === true);
        setConfigReady(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setConfigReady(false);
        }
      });

    return () => controller.abort();
  }, []);

  // Verificar si el estudiante ya tiene el curso
  useEffect(() => {
    const controller = new AbortController();

    setAcceso('checking');

    if (!token) {
      setAcceso('guest');
      return;
    }

    if (esAdmin) {
      setAcceso('admin');
      return;
    }

    if (!usuarioId) {
      setAcceso('error');
      return;
    }

    async function verificarInscripcion() {
      try {
        const cursos = await request(
          `/api/mis-cursos/${usuarioId}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(cursos)) {
          throw new Error('Respuesta inválida');
        }

        const inscrito = cursos.some(
          item => String(item._id) === String(id)
        );

        setAcceso(
          inscrito ? 'enrolled' : 'not-enrolled'
        );

      } catch {
        if (!controller.signal.aborted) {
          setAcceso('error');
        }
      }
    }

    verificarInscripcion();

    return () => controller.abort();

  }, [id, token, usuarioId, esAdmin]);

  const alternarModulo = (index) => {
    setModulosAbiertos(previous =>
      previous.includes(index)
        ? previous.filter(item => item !== index)
        : [...previous, index]
    );
  };

  // Validar cupones desde el backend
  const handleValidarCupon = async () => {
    if (
      !codigoInput.trim() ||
      validandoCupon ||
      procesandoPago
    ) return;

    setValidandoCupon(true);
    setErrorCupon('');
    setErrorPago('');

    try {
      const data = await request(
        '/api/cupones/validar',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            codigo: codigoInput.trim()
          })
        }
      );

      setCuponAplicado(data);
      checkoutKeyRef.current = null;

    } catch (error) {
      setErrorCupon(error.message);
      setCuponAplicado(null);
      checkoutKeyRef.current = null;

    } finally {
      setValidandoCupon(false);
    }
  };

  const removerCupon = () => {
    if (procesandoPago) return;

    setCuponAplicado(null);
    setCodigoInput('');
    setErrorCupon('');
    setErrorPago('');
    checkoutKeyRef.current = null;
  };

  // Mantener lógica de Stripe e idempotencia
  const handlePagoInteligente = async () => {
    if (operationRef.current) return;

    if (!token) {
      navigate('/login');
      return;
    }

    if (esAdmin || acceso === 'enrolled') {
      navigate(`/clase/${id}`);
      return;
    }

    if (
      acceso !== 'not-enrolled' ||
      !configReady ||
      !precioValido ||
      validandoCupon
    ) {
      return;
    }

    operationRef.current = true;

    setProcesandoPago(true);
    setErrorPago('');

    try {
      const datosCompra = {
        cursoId: curso._id,
        codigo: cuponAplicado?.codigo
      };

      // Cursos gratuitos o cupones del 100%
      if (
        demoMode ||
        precioBase === 0 ||
        descuento === 100
      ) {
        await request('/api/comprar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(datosCompra)
        });

        navigate(`/clase/${curso._id}`);
        return;
      }

      if (centavos <= 0) {
        throw new Error(
          'El importe del curso no permite completar el pago'
        );
      }

      // Generar una clave por operación de compra
      if (!checkoutKeyRef.current) {
        checkoutKeyRef.current =
          crypto.randomUUID();
      }

      const data = await request(
        '/api/create-checkout-session',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': checkoutKeyRef.current
          },
          body: JSON.stringify(datosCompra)
        }
      );

      if (!data.url) {
        throw new Error(
          'No se recibió una sesión de pago válida'
        );
      }

      const checkoutUrl = new URL(data.url);

      if (
        checkoutUrl.protocol !== 'https:' ||
        checkoutUrl.hostname !== 'checkout.stripe.com'
      ) {
        throw new Error(
          'La dirección de pago no es válida'
        );
      }

      window.location.assign(checkoutUrl.href);

    } catch (error) {
      setErrorPago(error.message);

    } finally {
      operationRef.current = false;
      setProcesandoPago(false);
    }
  };

  if (cargando) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 bg-slate-50">
        <Loader2
          size={38}
          className="animate-spin text-blue-700"
        />

        <p role="status" className="text-slate-500">
          Consultando información del curso...
        </p>
      </div>
    );
  }

  if (!curso) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-5 p-6">
        <AlertCircle
          size={40}
          className="text-slate-400"
        />

        <h1 className="text-2xl font-bold text-slate-900">
          Curso no disponible
        </h1>

        <p className="text-slate-600">
          {errorCurso || 'No se encontró el curso solicitado.'}
        </p>

        <Link
          to="/"
          className="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white"
        >
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const tieneAcceso =
    acceso === 'enrolled' || acceso === 'admin';

  return (
    <div className="min-h-screen bg-[#F5F7FB]">

      {/* HERO DEL CURSO */}
      <section className="bg-gradient-to-br from-[#102D73] via-[#173D91] to-[#2454D6] text-white">

        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-16">

          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-blue-100 hover:text-white"
          >
            <ArrowLeft size={17} />
            Volver al catálogo
          </Link>

          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">

            <div>

              <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-blue-200">
                GO CAC · Educación en salud
              </p>

              <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold">
                {curso.category || 'Formación continua'}
              </span>

              <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                {curso.title}
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
                {curso.description ||
                  'La descripción de este curso estará disponible próximamente.'}
              </p>

              <div className="mt-8 flex flex-wrap gap-5 text-sm text-blue-100">

                <span className="inline-flex items-center gap-2">
                  <GraduationCap size={20} />

                  {curso.partnerName ||
                    'GO CAC'}
                </span>

                <span className="inline-flex items-center gap-2">
                  <Monitor size={18} />

                  {curso.type || 'Curso en línea'}
                </span>

              </div>

            </div>

            <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/10 shadow-xl">

              <CourseImage
                src={curso.image}
                alt={`Portada de ${curso.title}`}
                className="aspect-video w-full lg:aspect-[4/3]"
              />

            </div>

          </div>
        </div>

      </section>

      {/* CONTENIDO PRINCIPAL */}
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">

        {/* INDICADORES REALES */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {[
            {
              Icon: BookOpen,
              title: 'Módulos',
              value: modulos.length
            },
            {
              Icon: PlayCircle,
              title: 'Clases',
              value: totalClases
            },
            {
              Icon: Monitor,
              title: 'Modalidad',
              value: curso.type || 'En línea'
            }
          ].map(({ Icon, title, value }) => (
            <div
              key={title}
              className={`${panelClass} flex items-center gap-4 p-5`}
            >
              <div className="rounded-2xl bg-blue-50 p-3 text-blue-700">
                <Icon size={25} strokeWidth={1.8} />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  {title}
                </p>

                <p className="mt-1 text-xl font-bold text-slate-900">
                  {value}
                </p>
              </div>
            </div>
          ))}

        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">

          {/* COLUMNA ACADÉMICA */}
          <div className="min-w-0 space-y-6">

            {/* DESCRIPCIÓN */}
            <section className={`${panelClass} p-6 sm:p-8`}>

              <h2 className="mb-4 text-xl font-bold text-slate-900">
                Acerca de este curso
              </h2>

              <p className="whitespace-pre-line leading-relaxed text-slate-600">
                {curso.description ||
                  'Descripción académica pendiente.'}
              </p>

            </section>

            {/* TEMARIO */}
            <section className={`${panelClass} overflow-hidden`}>

              <div className="p-6 sm:p-8">

                <h2 className="text-xl font-bold text-slate-900">
                  Contenido académico
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {modulos.length} módulos · {totalClases} clases
                </p>

              </div>

              {modulos.length === 0 ? (
                <div className="border-t border-slate-100 p-10 text-center text-sm text-slate-500">
                  El temario todavía no está disponible.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border-t border-slate-200">

                  {modulos.map((modulo, index) => {
                    const abierto =
                      modulosAbiertos.includes(index);

                    return (
                      <div key={modulo._id || index}>

                        <button
                          type="button"
                          aria-expanded={abierto}
                          onClick={() => alternarModulo(index)}
                          className="flex w-full items-center gap-4 bg-slate-50 px-6 py-5 text-left hover:bg-blue-50"
                        >

                          <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                            <BookOpen size={20} />
                          </div>

                          <div className="min-w-0 flex-1">

                            <p className="text-xs font-medium text-blue-700">
                              Módulo {index + 1}
                            </p>

                            <h3 className="mt-1 font-semibold text-slate-900">
                              {modulo.titulo}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              {(modulo.clases || []).length} clases
                            </p>

                          </div>

                          <ChevronDown
                            size={20}
                            className={`shrink-0 text-slate-500 transition-transform ${
                              abierto ? 'rotate-180' : ''
                            }`}
                          />

                        </button>

                        {abierto && (
                          <div className="divide-y divide-slate-100 px-6">

                            {(modulo.clases || []).length === 0 && (
                              <p className="py-5 text-sm text-slate-500">
                                Todavía no hay clases en este módulo.
                              </p>
                            )}

                            {(modulo.clases || []).map(
                              (clase, claseIndex) => (
                                <div
                                  key={clase._id || claseIndex}
                                  className="flex items-center gap-3 py-4"
                                >

                                  <PlayCircle
                                    size={19}
                                    className="shrink-0 text-blue-600"
                                  />

                                  <span className="flex-1 text-sm text-slate-700">
                                    {clase.titulo}
                                  </span>

                                  <span className="text-xs text-slate-500">
                                    {clase.duracion || '—'}
                                  </span>

                                  {!tieneAcceso && (
                                    <Lock
                                      size={14}
                                      className="shrink-0 text-slate-400"
                                    />
                                  )}

                                </div>
                              )
                            )}

                          </div>
                        )}

                      </div>
                    );
                  })}

                </div>
              )}

            </section>

            {/* INSTRUCTOR */}
            <section className={`${panelClass} p-6 sm:p-8`}>

              <h2 className="mb-6 text-xl font-bold text-slate-900">
                Instructor o institución
              </h2>

              <div className="flex items-center gap-4">

                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-800">
                  <UserRound size={29} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    {curso.partnerName || 'GO CAC'}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Responsable del curso registrado
                  </p>
                </div>

              </div>

            </section>

          </div>

          {/* COLUMNA DE INSCRIPCIÓN */}
          <aside className="lg:sticky lg:top-32">

            <div className={`${panelClass} p-6`}>

              <div className="mb-6 flex items-center gap-3">

                <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                  <GraduationCap size={24} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Inscripción al curso
                  </h2>

                  <p className="text-xs text-slate-500">
                    Plataforma educativa GO CAC
                  </p>
                </div>

              </div>

              {tieneAcceso ? (
                <div className="space-y-4">

                  <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-emerald-800">

                    <CheckCircle2
                      size={21}
                      className="shrink-0"
                    />

                    <div>
                      <p className="text-sm font-semibold">
                        {esAdmin
                          ? 'Acceso administrativo'
                          : 'Ya estás inscrito'}
                      </p>

                      <p className="mt-1 text-xs">
                        Puedes acceder al aula del curso.
                      </p>
                    </div>

                  </div>

                  <Link
                    to={`/clase/${curso._id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-4 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    Ir al aula
                    <ArrowRight size={18} />
                  </Link>

                  {esAdmin && (
                    <Link
                      to="/teacher"
                      className="flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Gestionar curso
                    </Link>
                  )}

                </div>
              ) : (
                <>

                  {/* PRECIO REAL */}
                  <div className="mb-6 rounded-xl bg-slate-50 p-5">

                    <p className="text-sm font-medium text-slate-500">
                      Precio del curso
                    </p>

                    <p className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900">
                      {precioValido
                        ? money(precioFinal)
                        : '—'}
                    </p>

                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      MXN
                    </p>

                    {cuponAplicado && (
                      <p className="mt-3 text-sm text-slate-400 line-through">
                        {money(precioBase)} MXN
                      </p>
                    )}

                  </div>

                  {/* CUPÓN */}
                  <div className="mb-6">

                    <label
                      htmlFor="codigo-cupon"
                      className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"
                    >
                      <TicketPercent
                        size={17}
                        className="text-blue-700"
                      />
                      Código de descuento
                    </label>

                    <div className="flex gap-2">

                      <input
                        id="codigo-cupon"
                        type="text"
                        maxLength={32}
                        value={codigoInput}
                        onChange={event =>
                          setCodigoInput(
                            event.target.value.toUpperCase()
                          )
                        }
                        disabled={
                          Boolean(cuponAplicado) ||
                          procesandoPago ||
                          validandoCupon
                        }
                        placeholder="Ingresa tu código"
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-200"
                      />

                      {cuponAplicado ? (
                        <button
                          type="button"
                          aria-label="Eliminar cupón"
                          disabled={procesandoPago}
                          onClick={removerCupon}
                          className="rounded-lg border border-slate-200 px-3 text-slate-600 hover:bg-red-50"
                        >
                          <X size={18} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleValidarCupon}
                          disabled={
                            !codigoInput.trim() ||
                            validandoCupon ||
                            procesandoPago
                          }
                          className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          {validandoCupon
                            ? 'Validando...'
                            : 'Aplicar'}
                        </button>
                      )}

                    </div>

                    {errorCupon && (
                      <p
                        role="alert"
                        className="mt-3 text-xs text-red-600"
                      >
                        {errorCupon}
                      </p>
                    )}

                    {cuponAplicado && (
                      <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">

                        <CheckCircle2 size={17} />

                        Descuento del {descuento}% aplicado

                      </div>
                    )}

                  </div>

                  {!precioValido && (
                    <p className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                      El precio del curso todavía no está configurado.
                    </p>
                  )}

                  {acceso === 'error' && (
                    <div
                      role="alert"
                      className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800"
                    >
                      No fue posible verificar tu inscripción.
                      Actualiza la página o inicia sesión nuevamente.
                    </div>
                  )}

                  {!configReady && (
                    <p className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                      La configuración de pagos no está disponible.
                    </p>
                  )}

                  {errorPago && (
                    <div
                      role="alert"
                      className="mb-4 flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-700"
                    >
                      <AlertCircle
                        size={17}
                        className="shrink-0"
                      />

                      {errorPago}
                    </div>
                  )}

                  {/* BOTÓN DE PAGO */}
                  <button
                    type="button"
                    onClick={handlePagoInteligente}
                    disabled={
                      procesandoPago ||
                      validandoCupon ||
                      acceso === 'checking' ||
                      acceso === 'error' ||
                      (!configReady && Boolean(token)) ||
                      (!precioValido && Boolean(token))
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >

                    {procesandoPago ? (
                      <Loader2
                        size={19}
                        className="animate-spin"
                      />
                    ) : (
                      <CreditCard size={19} />
                    )}

                    {procesandoPago
                      ? 'Procesando...'
                      : acceso === 'checking'
                      ? 'Verificando acceso...'
                      : !token
                      ? 'Inicia sesión para inscribirte'
                      : demoMode
                      ? 'Inscripción de demostración'
                      : precioFinal === 0
                      ? 'Inscribirme gratis'
                      : 'Proceder al pago seguro'}

                  </button>

                  <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">

                    <ShieldCheck
                      size={18}
                      className="text-blue-700"
                    />

                    Pagos mediante Stripe Checkout

                  </div>

                  <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
                    El acceso al contenido se habilita después
                    de confirmar la inscripción o el pago.
                  </p>

                </>
              )}

            </div>

          </aside>

        </div>

        {/* CURSOS RELACIONADOS REALES */}
        {relacionados.length > 0 && (
          <section className="mt-12">

            <h2 className="mb-6 text-2xl font-bold text-slate-900">
              Cursos relacionados
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

              {relacionados.map(item => (
                <Link
                  key={item._id}
                  to={`/curso/${item._id}`}
                  className={`${panelClass} overflow-hidden transition hover:border-blue-200 hover:shadow-md`}
                >

                  <CourseImage
                    src={item.image}
                    alt={`Portada de ${item.title}`}
                    className="aspect-video w-full"
                  />

                  <div className="p-5">

                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      {item.category || 'Formación continua'}
                    </p>

                    <h3 className="mt-3 font-bold text-slate-900">
                      {item.title}
                    </h3>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">

                      <span className="text-sm font-semibold text-slate-800">
                        {Number.isFinite(item.price)
                          ? `${money(item.price)} MXN`
                          : 'Precio pendiente'}
                      </span>

                      <ArrowRight
                        size={18}
                        className="text-blue-700"
                      />

                    </div>

                  </div>

                </Link>
              ))}

            </div>

          </section>
        )}

      </div>

    </div>
  );
}

export default CourseDetail;
