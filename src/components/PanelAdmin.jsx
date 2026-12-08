
import { apiFetch } from '../api';
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  CreditCard,
  TicketPercent,
  ShieldCheck,
  Search,
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Menu,
  X,
  UserRound,
  Clock,
  ChevronRight
} from 'lucide-react';

const navigation = [
  { id: 'resumen', label: 'Resumen general', Icon: LayoutDashboard },
  { id: 'usuarios', label: 'Usuarios', Icon: Users },
  { id: 'cursos', label: 'Cursos', Icon: BookOpen },
  { id: 'pagos', label: 'Pagos y reembolsos', Icon: CreditCard },
  { id: 'cupones', label: 'Cupones', Icon: TicketPercent }
];

const roles = {
  admin: 'Administrador',
  maestro: 'Instructor',
  alumno: 'Estudiante'
};

const paymentStatus = {
  pending: 'Pendiente',
  paid: 'Pagado',
  failed: 'Fallido',
  refund_pending: 'Reembolso pendiente',
  partially_refunded: 'Reembolso parcial',
  refunded: 'Reembolsado',
  disputed: 'En disputa',
  chargeback_lost: 'Contracargo perdido'
};

const money = (value) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(Number(value || 0));

const formatDate = (value) =>
  value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleDateString('es-MX')
    : '—';

const panelClass =
  'rounded-2xl border border-slate-200 bg-white shadow-sm';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-blue-600';

const thClass =
  'px-5 py-4 text-xs font-semibold uppercase tracking-wide';

const tdClass =
  'px-5 py-4 text-sm text-slate-700';

async function request(path, options) {
  const response = await apiFetch(path, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'No fue posible completar la operación');
  }

  return data;
}

function StatCard({ Icon, label, value, description, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-emerald-50 text-emerald-700',
    purple: 'bg-violet-50 text-violet-700',
    amber: 'bg-amber-50 text-amber-700'
  };

  return (
    <div className={`${panelClass} p-5`}>
      <div className="flex items-start gap-4">
        <div className={`rounded-2xl p-3 ${colors[color]}`}>
          <Icon size={25} strokeWidth={1.8} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-600">
            {label}
          </p>

          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ Icon, title, description, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-6">
      <div className="flex items-start gap-3">
        <Icon
          size={23}
          strokeWidth={1.8}
          className="mt-0.5 text-blue-700"
        />

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {title}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        </div>
      </div>

      {action}
    </div>
  );
}

function EmptyState({ Icon, title, description }) {
  return (
    <div className="px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Icon size={27} strokeWidth={1.6} />
      </div>

      <p className="font-semibold text-slate-800">
        {title}
      </p>

      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

function RoleBadge({ role }) {
  const styles = {
    admin: 'bg-violet-50 text-violet-700',
    maestro: 'bg-blue-50 text-blue-700',
    alumno: 'bg-slate-100 text-slate-700'
  };

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[role] || styles.alumno}`}>
      {roles[role] || role}
    </span>
  );
}

const PanelAdmin = () => {
  const [section, setSection] = useState('resumen');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [usuarios, setUsuarios] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [cupones, setCupones] = useState([]);
  const [pagos, setPagos] = useState([]);

  const [totalPagos, setTotalPagos] = useState(0);
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPages, setPaymentPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [updatedAt, setUpdatedAt] = useState(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('todos');
  const [savingUser, setSavingUser] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const currentUserId = localStorage.getItem('usuarioId');
  const currentRole = localStorage.getItem('rolUsuario');

  const cargarDatos = useCallback(async (signal) => {
    setLoading(true);

    const results = await Promise.allSettled([
      request('/api/usuarios', { signal }),
      request('/api/instructor/cursos', { signal }),
      request('/api/cupones', { signal }),
      request(
        `/api/admin/pagos?page=${paymentPage}&limit=25`,
        { signal }
      )
    ]);

    if (signal?.aborted) return;

    const nextErrors = {};
    const [usersResult, coursesResult, couponsResult, paymentsResult] = results;

    if (usersResult.status === 'fulfilled') {
      setUsuarios(usersResult.value);
    } else {
      setUsuarios([]);
      nextErrors.usuarios = 'No fue posible consultar los usuarios.';
    }

    if (coursesResult.status === 'fulfilled') {
      setCursos(coursesResult.value);
    } else {
      setCursos([]);
      nextErrors.cursos = 'No fue posible consultar los cursos.';
    }

    if (couponsResult.status === 'fulfilled') {
      setCupones(couponsResult.value);
    } else {
      setCupones([]);
      nextErrors.cupones = 'No fue posible consultar los cupones.';
    }

    if (paymentsResult.status === 'fulfilled') {
      const data = paymentsResult.value;

      setPagos(data.payments || []);
      setTotalPagos(data.total || 0);
      setPaymentPages(data.pages || 0);
    } else {
      setPagos([]);
      setTotalPagos(0);
      setPaymentPages(0);
      nextErrors.pagos = 'No fue posible consultar los pagos.';
    }

    setErrors(nextErrors);
    setUpdatedAt(new Date());
    setLoading(false);
  }, [paymentPage]);

  useEffect(() => {
    if (currentRole !== 'admin') return;

    const controller = new AbortController();
    cargarDatos(controller.signal);

    return () => controller.abort();
  }, [cargarDatos, currentRole]);

  const changeSection = (value) => {
    setSection(value);
    setMobileMenu(false);
    setMensaje(null);
  };

  const cambiarRol = async (user, nuevoRol) => {
    if (!currentUserId || String(user._id) === currentUserId) {
      setMensaje({
        type: 'error',
        text: 'No puedes modificar tu propio rol.'
      });
      return;
    }

    if (user.rol === nuevoRol) return;

    const confirmed = window.confirm(
      `¿Cambiar el rol de ${user.nombre} a ${roles[nuevoRol]}?`
    );

    if (!confirmed) return;

    setSavingUser(user._id);
    setMensaje(null);

    try {
      await request('/api/usuarios/rol', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          usuarioId: user._id,
          nuevoRol
        })
      });

      setMensaje({
        type: 'success',
        text: 'El rol del usuario se actualizó correctamente.'
      });

      await cargarDatos();
    } catch (error) {
      setMensaje({
        type: 'error',
        text: error.message
      });
    } finally {
      setSavingUser(null);
    }
  };

  const filteredUsers = usuarios.filter((user) => {
    const text = [
      user.nombre,
      user.email,
      user.empresa
    ].filter(Boolean).join(' ').toLowerCase();

    return (
      text.includes(search.trim().toLowerCase()) &&
      (roleFilter === 'todos' || user.rol === roleFilter)
    );
  });

  const activeCoupons = cupones.filter(
    (coupon) => coupon.activo
  ).length;

  const activeSection = navigation.find(
    (item) => item.id === section
  );

  const renderError = (key) => (
    <div
      role="alert"
      className="m-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <AlertCircle size={20} className="shrink-0" />
      {errors[key]}
    </div>
  );

  const renderUsers = (recent = false) => {
    const items = recent
      ? usuarios.slice(0, 5)
      : filteredUsers;

    if (errors.usuarios) return renderError('usuarios');

    if (!items.length) {
      return (
        <EmptyState
          Icon={Users}
          title="No se encontraron usuarios"
          description="Los usuarios aparecerán aquí cuando existan registros que coincidan con la consulta."
        />
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-slate-900 text-white">
            <tr>
              <th scope="col" className={thClass}>Nombre</th>
              <th scope="col" className={thClass}>Correo</th>
              <th scope="col" className={thClass}>Empresa</th>
              <th scope="col" className={thClass}>Rol</th>
              <th scope="col" className={thClass}>Registro</th>

              {!recent && (
                <th scope="col" className={thClass}>
                  Acciones
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {items.map((user) => {
              const isSelf =
                String(user._id) === currentUserId;

              return (
                <tr
                  key={user._id}
                  className="hover:bg-slate-50 transition"
                >
                  <td className={tdClass}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-800">
                        {(user.nombre || 'U')
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div>
                        <p className="font-semibold text-slate-900">
                          {user.nombre}
                        </p>

                        {isSelf && (
                          <p className="text-xs text-slate-500">
                            Tu cuenta
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className={tdClass}>
                    {user.email}
                  </td>

                  <td className={tdClass}>
                    {user.empresa || '—'}
                  </td>

                  <td className={tdClass}>
                    <RoleBadge role={user.rol} />
                  </td>

                  <td className={tdClass}>
                    {formatDate(user.fechaRegistro)}
                  </td>

                  {!recent && (
                    <td className={tdClass}>
                      {isSelf ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <ShieldCheck size={16} />
                          Cuenta protegida
                        </span>
                      ) : (
                        <select
                          aria-label={`Rol de ${user.nombre}`}
                          value={user.rol}
                          disabled={
                            !currentUserId ||
                            savingUser !== null
                          }
                          onChange={(event) =>
                            cambiarRol(user, event.target.value)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-blue-200 disabled:opacity-50"
                        >
                          <option value="alumno">
                            Estudiante
                          </option>

                          <option value="maestro">
                            Instructor
                          </option>

                          <option value="admin">
                            Administrador
                          </option>
                        </select>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  if (currentRole !== 'admin') {
    return (
      <EmptyState
        Icon={ShieldCheck}
        title="Acceso restringido"
        description="Esta sección requiere permisos de administrador."
      />
    );
  }

  return (
    <div className="min-h-[85vh] bg-[#F5F7FB]">

      {/* Navegación móvil */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <span className="font-semibold text-slate-800">
          Administración
        </span>

        <button
          type="button"
          aria-label="Abrir o cerrar navegación administrativa"
          aria-expanded={mobileMenu}
          onClick={() => setMobileMenu(!mobileMenu)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
        >
          {mobileMenu ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className="flex min-h-[85vh] flex-col lg:flex-row">

        {/* Menú lateral */}
        <aside className={`${mobileMenu ? 'block' : 'hidden'} w-full shrink-0 bg-gradient-to-b from-[#12377D] to-[#081F4D] text-white lg:block lg:w-64`}>
          <div className="px-5 py-7">

            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-xl bg-white/10 p-3">
                <ShieldCheck size={25} />
              </div>

              <div>
                <p className="font-bold tracking-wide">
                  GO CAC
                </p>

                <p className="text-xs text-blue-200">
                  Administración
                </p>
              </div>
            </div>

            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-blue-200">
              Gestión de plataforma
            </p>

            <nav
              aria-label="Navegación administrativa"
              className="space-y-2"
            >
              {navigation.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={section === id ? 'page' : undefined}
                  onClick={() => changeSection(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-white ${
                    section === id
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon
                    size={20}
                    strokeWidth={1.8}
                    className="shrink-0"
                  />

                  {label}
                </button>
              ))}
            </nav>

            <div className="my-7 border-t border-white/15" />

            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-blue-200">
              Espacios de trabajo
            </p>

            <Link
              to="/teacher"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-blue-100 hover:bg-white/10 transition"
            >
              <GraduationCap size={20} />
              Panel Instructor
              <ArrowUpRight size={15} className="ml-auto" />
            </Link>

            <Link
              to="/"
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-blue-100 hover:bg-white/10 transition"
            >
              <ArrowLeft size={20} />
              Volver al inicio
            </Link>

            <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} />

                <span className="text-xs font-semibold">
                  Acceso administrativo
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-blue-200">
                Área reservada para usuarios autorizados.
              </p>
            </div>

          </div>
        </aside>

        {/* Contenido principal */}
        <div className="min-w-0 flex-1 p-4 sm:p-6 xl:p-8">

          <div className="mx-auto max-w-[1600px]">

            {/* Encabezado del dashboard */}
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">

              <div>
                <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                  Administración
                  <ChevronRight size={13} />
                  {activeSection?.label}
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  {section === 'resumen'
                    ? 'Panel de Administración'
                    : activeSection?.label}
                </h1>

                <p className="mt-2 text-sm text-slate-600">
                  Gestión central de la plataforma GO CAC.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">

                {updatedAt && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock size={16} />

                    Última consulta:{' '}
                    {updatedAt.toLocaleTimeString('es-MX', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading || savingUser !== null}
                  onClick={() => cargarDatos()}
                  className={`${buttonClass} border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 disabled:opacity-50`}
                >
                  <RefreshCw
                    size={17}
                    className={loading ? 'animate-spin' : ''}
                  />

                  Actualizar
                </button>

              </div>
            </div>

            {mensaje && (
              <div
                role={mensaje.type === 'error' ? 'alert' : 'status'}
                className={`mb-6 flex items-center gap-3 rounded-xl border p-4 text-sm ${
                  mensaje.type === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                }`}
              >
                {mensaje.type === 'error'
                  ? <AlertCircle size={20} />
                  : <CheckCircle2 size={20} />}

                {mensaje.text}

                <button
                  type="button"
                  aria-label="Cerrar mensaje"
                  onClick={() => setMensaje(null)}
                  className="ml-auto"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {loading ? (
              <div
                role="status"
                className={`${panelClass} flex min-h-64 flex-col items-center justify-center gap-4`}
              >
                <Loader2
                  size={32}
                  className="animate-spin text-blue-700"
                />

                <p className="text-sm text-slate-500">
                  Consultando información de la plataforma...
                </p>
              </div>
            ) : (
              <>

                {/* RESUMEN */}
                {section === 'resumen' && (
                  <>
                    <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">

                      <StatCard
                        Icon={Users}
                        label="Usuarios consultados"
                        value={errors.usuarios ? '—' : usuarios.length}
                        description="Hasta 100 registros recientes"
                        color="blue"
                      />

                      <StatCard
                        Icon={BookOpen}
                        label="Cursos registrados"
                        value={errors.cursos ? '—' : cursos.length}
                        description="Oferta académica registrada"
                        color="purple"
                      />

                      <StatCard
                        Icon={CreditCard}
                        label="Órdenes de pago"
                        value={errors.pagos ? '—' : totalPagos}
                        description="Todos los estados de pago"
                        color="green"
                      />

                      <StatCard
                        Icon={TicketPercent}
                        label="Cupones activos"
                        value={errors.cupones ? '—' : activeCoupons}
                        description="Cupones habilitados"
                        color="amber"
                      />

                    </div>

                    {Object.keys(errors).length > 0 && (
                      <div
                        role="alert"
                        className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                      >
                        Algunos indicadores no pudieron consultarse.
                        Puedes intentar nuevamente con Actualizar.
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">

                      <section className={`${panelClass} overflow-hidden`}>
                        <SectionTitle
                          Icon={Users}
                          title="Usuarios recientes"
                          description="Últimos registros de la plataforma."
                          action={
                            <button
                              type="button"
                              onClick={() => changeSection('usuarios')}
                              className="flex items-center gap-2 text-sm font-semibold text-blue-700"
                            >
                              Ver todos
                              <ArrowRight size={16} />
                            </button>
                          }
                        />

                        {renderUsers(true)}
                      </section>

                      <section className={panelClass}>
                        <SectionTitle
                          Icon={LayoutDashboard}
                          title="Accesos rápidos"
                          description="Herramientas de gestión."
                        />

                        <div className="space-y-3 px-6 pb-6">

                          <Link
                            to="/teacher"
                            className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-semibold text-blue-800 hover:bg-blue-100 transition"
                          >
                            <BookOpen size={20} />
                            Gestionar cursos
                            <ArrowRight size={16} className="ml-auto" />
                          </Link>

                          {[
                            { id: 'usuarios', label: 'Gestionar usuarios', Icon: UserRound },
                            { id: 'pagos', label: 'Consultar pagos', Icon: CreditCard },
                            { id: 'cupones', label: 'Consultar cupones', Icon: TicketPercent }
                          ].map(({ id, label, Icon }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => changeSection(id)}
                              className="flex w-full items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-left text-sm font-semibold text-blue-800 hover:bg-blue-100 transition"
                            >
                              <Icon size={20} />
                              {label}
                              <ArrowRight size={16} className="ml-auto" />
                            </button>
                          ))}

                        </div>
                      </section>

                    </div>
                  </>
                )}

                {/* USUARIOS */}
                {section === 'usuarios' && (
                  <section className={`${panelClass} overflow-hidden`}>

                    <SectionTitle
                      Icon={Users}
                      title="Gestión de usuarios"
                      description="Consulta de cuentas y administración de permisos."
                    />

                    <div className="flex flex-col gap-3 px-6 pb-6 sm:flex-row">

                      <div className="relative flex-1">
                        <Search
                          size={19}
                          className="absolute left-3 top-3 text-slate-400"
                        />

                        <input
                          type="search"
                          aria-label="Buscar usuarios"
                          placeholder="Buscar por nombre, correo o empresa..."
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-200"
                        />
                      </div>

                      <select
                        aria-label="Filtrar por rol"
                        value={roleFilter}
                        onChange={(event) => setRoleFilter(event.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                      >
                        <option value="todos">Todos los roles</option>
                        <option value="admin">Administradores</option>
                        <option value="maestro">Instructores</option>
                        <option value="alumno">Estudiantes</option>
                      </select>

                    </div>

                    {renderUsers()}

                    {!errors.usuarios && (
                      <div className="border-t border-slate-100 p-5 text-xs text-slate-500">
                        Mostrando {filteredUsers.length} de {usuarios.length} usuarios consultados.
                        La API devuelve hasta 100 registros.
                      </div>
                    )}

                  </section>
                )}

                {/* CURSOS */}
                {section === 'cursos' && (
                  <section className={`${panelClass} overflow-hidden`}>

                    <SectionTitle
                      Icon={BookOpen}
                      title="Oferta académica"
                      description="Consulta los cursos registrados en GO CAC."
                      action={
                        <Link
                          to="/teacher"
                          className={`${buttonClass} bg-blue-700 text-white hover:bg-blue-800`}
                        >
                          Gestionar cursos
                          <ArrowUpRight size={16} />
                        </Link>
                      }
                    />

                    {errors.cursos ? renderError('cursos') : cursos.length === 0 ? (
                      <EmptyState
                        Icon={BookOpen}
                        title="Todavía no hay cursos"
                        description="Puedes crear el primer curso desde el espacio de trabajo Instructor."
                      />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[580px] text-left">
                          <thead className="bg-slate-900 text-white">
                            <tr>
                              <th scope="col" className={thClass}>Curso</th>
                              <th scope="col" className={thClass}>Categoría</th>
                              <th scope="col" className={thClass}>Módulos</th>
                              <th scope="col" className={thClass}>Precio MXN</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {cursos.map((course) => (
                              <tr key={course._id} className="hover:bg-slate-50">

                                <td className={`${tdClass} font-semibold`}>
                                  {course.title}
                                </td>

                                <td className={tdClass}>
                                  {course.category || '—'}
                                </td>

                                <td className={tdClass}>
                                  {course.modulos?.length || 0}
                                </td>

                                <td className={tdClass}>
                                  {course.price == null ? '—' : money(course.price)}
                                </td>

                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                  </section>
                )}

                {/* PAGOS */}
                {section === 'pagos' && (
                  <section className={`${panelClass} overflow-hidden`}>

                    <SectionTitle
                      Icon={CreditCard}
                      title="Historial de pagos y reembolsos"
                      description="Órdenes registradas por la plataforma."
                    />

                    {errors.pagos ? renderError('pagos') : pagos.length === 0 ? (
                      <EmptyState
                        Icon={CreditCard}
                        title="No hay pagos en esta página"
                        description="Las órdenes de compra aparecerán aquí cuando se registren desde GO CAC."
                      />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[750px] text-left">
                          <thead className="bg-slate-900 text-white">
                            <tr>
                              <th scope="col" className={thClass}>Fecha</th>
                              <th scope="col" className={thClass}>Orden</th>
                              <th scope="col" className={thClass}>Importe MXN</th>
                              <th scope="col" className={thClass}>Reembolsado</th>
                              <th scope="col" className={thClass}>Estado</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {pagos.map((payment) => (
                              <tr key={payment._id} className="hover:bg-slate-50">

                                <td className={tdClass}>
                                  {formatDate(payment.createdAt)}
                                </td>

                                <td className={tdClass}>
                                  <span className="font-mono text-xs">
                                    {payment._id}
                                  </span>
                                </td>

                                <td className={`${tdClass} font-semibold`}>
                                  {money(payment.amount / 100)}
                                </td>

                                <td className={tdClass}>
                                  {money((payment.amountRefunded || 0) / 100)}
                                </td>

                                <td className={tdClass}>
                                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                    payment.status === 'paid'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}>
                                    {paymentStatus[payment.status] || payment.status}
                                  </span>
                                </td>

                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {!errors.pagos && (
                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-5">

                        <p className="text-xs text-slate-500">
                          Total de órdenes: {totalPagos}
                        </p>

                        <div className="flex items-center gap-3">

                          <button
                            type="button"
                            disabled={paymentPage <= 1}
                            onClick={() => setPaymentPage((page) => page - 1)}
                            className={`${buttonClass} border border-slate-200 disabled:opacity-40`}
                          >
                            Anterior
                          </button>

                          <span className="text-xs text-slate-600">
                            Página {paymentPage} de {Math.max(1, paymentPages)}
                          </span>

                          <button
                            type="button"
                            disabled={paymentPage >= paymentPages}
                            onClick={() => setPaymentPage((page) => page + 1)}
                            className={`${buttonClass} border border-slate-200 disabled:opacity-40`}
                          >
                            Siguiente
                          </button>

                        </div>
                      </div>
                    )}

                  </section>
                )}

                {/* CUPONES */}
                {section === 'cupones' && (
                  <section className={`${panelClass} overflow-hidden`}>

                    <SectionTitle
                      Icon={TicketPercent}
                      title="Cupones y promociones"
                      description="Consulta de descuentos registrados."
                    />

                    {errors.cupones ? renderError('cupones') : cupones.length === 0 ? (
                      <EmptyState
                        Icon={TicketPercent}
                        title="Todavía no hay cupones"
                        description="Los descuentos registrados aparecerán en esta sección."
                      />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[550px] text-left">
                          <thead className="bg-slate-900 text-white">
                            <tr>
                              <th scope="col" className={thClass}>Código</th>
                              <th scope="col" className={thClass}>Descuento</th>
                              <th scope="col" className={thClass}>Usos</th>
                              <th scope="col" className={thClass}>Estado</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {cupones.map((coupon) => (
                              <tr key={coupon._id} className="hover:bg-slate-50">

                                <td className={`${tdClass} font-mono font-semibold`}>
                                  {coupon.codigo}
                                </td>

                                <td className={tdClass}>
                                  {coupon.descuento}%
                                </td>

                                <td className={tdClass}>
                                  {coupon.usos || 0}
                                </td>

                                <td className={tdClass}>
                                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    coupon.activo
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {coupon.activo ? 'Activo' : 'Inactivo'}
                                  </span>
                                </td>

                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                  </section>
                )}

              </>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500">
              <span>GO CAC · Gestión institucional</span>
              <span>Panel administrativo</span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default PanelAdmin;
