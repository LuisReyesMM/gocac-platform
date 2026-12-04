import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiFetch } from '../api';
import Hero from '../components/Hero';
import CourseCard from '../components/CourseCard';
import './Home.css';

const normalize = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const benefits = [
  ['01', 'Formación continua', 'Explora programas y consulta sus temarios.'],
  ['02', 'Aprende a tu ritmo', 'Retoma tus clases desde tu cuenta.'],
  ['03', 'Evalúa tu progreso', 'Consulta las evaluaciones disponibles en tus cursos.'],
];

const faqs = [
  ['¿Cómo comienzo?', 'Explora el catálogo, consulta el detalle de un curso e inicia sesión para inscribirte.'],
  ['¿Puedo retomar mis clases?', 'Accede a Mis clases desde tu cuenta para continuar tus cursos inscritos.'],
  ['¿Todos los cursos incluyen certificado?', 'Consulta las condiciones del curso. La emisión depende de los requisitos correspondientes.'],
  ['¿Dónde consulto el precio de un curso?', 'Abre el detalle del curso para consultar su precio y las condiciones de inscripción.'],
  ['¿Necesito experiencia previa?', 'Consulta los requisitos y el temario de cada programa antes de inscribirte.'],
];

const areas = [
  [
    'Medicina',
    'Actualización clínica y conocimientos para la práctica profesional.',
    'https://images.pexels.com/photos/8376277/pexels-photo-8376277.jpeg?auto=compress&cs=tinysrgb&w=900',
  ],
  [
    'Enfermería',
    'Atención integral, seguimiento del paciente y práctica asistencial.',
    'https://images.pexels.com/photos/7089401/pexels-photo-7089401.jpeg?auto=compress&cs=tinysrgb&w=900',
  ],
  [
    'Odontología',
    'Prevención, salud bucodental y procedimientos especializados.',
    'https://images.pexels.com/photos/3845810/pexels-photo-3845810.jpeg?auto=compress&cs=tinysrgb&w=900',
  ],
  [
    'Nutrición',
    'Alimentación saludable, bienestar y orientación nutricional.',
    'https://images.pexels.com/photos/5938367/pexels-photo-5938367.jpeg?auto=compress&cs=tinysrgb&w=900',
  ],
  [
    'Psicología',
    'Salud mental, acompañamiento emocional y herramientas terapéuticas.',
    'https://images.pexels.com/photos/7176026/pexels-photo-7176026.jpeg?auto=compress&cs=tinysrgb&w=900',
  ],
  [
    'Salud pública',
    'Prevención, comunidad y estrategias para el cuidado colectivo.',
    'https://images.pexels.com/photos/7088530/pexels-photo-7088530.jpeg?auto=compress&cs=tinysrgb&w=900',
  ],
];

const advantages = [
  ['book', 'Formación continua', 'Consulta los temarios y elige contenidos acordes con tus objetivos profesionales.'],
  ['screen', 'Aprendizaje flexible', 'Accede a tus clases en línea y continúa desde tu cuenta cuando lo necesites.'],
  ['check', 'Evalúa tus conocimientos', 'Consulta las evaluaciones y requisitos de cada programa.'],
];

const reviewCards = [
  {
    title: 'Experiencias reales',
    text: 'Prepararemos este espacio para mostrar reseñas verificadas de estudiantes y profesionales del área de la salud.',
    image: 'https://images.pexels.com/photos/7088524/pexels-photo-7088524.jpeg?auto=compress&cs=tinysrgb&w=500',
  },
  {
    title: 'Comunidad en crecimiento',
    text: 'El objetivo es que GO CAC transmita profesionalismo, cercanía y confianza desde el primer vistazo.',
    image: 'https://images.pexels.com/photos/5452293/pexels-photo-5452293.jpeg?auto=compress&cs=tinysrgb&w=500',
  },
  {
    title: 'Aprendizaje con enfoque humano',
    text: 'Diseñamos una plataforma clara y elegante para acompañar la formación de nuestra comunidad.',
    image: 'https://images.pexels.com/photos/7659563/pexels-photo-7659563.jpeg?auto=compress&cs=tinysrgb&w=500',
  },
];

function MedicalIcon({ kind }) {
  const paths = {
    book: 'M3 5 Q8 3 12 6 Q16 3 21 5 V19 Q16 17 12 20 Q8 17 3 19 Z M12 6 V20',
    screen: 'M3 4 H21 V16 H3 Z M8 21 H16 M12 16 V21',
    check: 'M12 2 L21 6 V12 Q21 18 12 22 Q3 18 3 12 V6 Z M8 12 L11 15 L16 9',
    medical: 'M12 3 V21 M3 12 H21',
  };
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[kind] || paths.medical} />
    </svg>
  );
}

export default function Home() {
  const [courses, setCourses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState('');
  const [expanded, setExpanded] = useState(false);
  const location = useLocation();
  const search = new URLSearchParams(location.search).get('search') || '';

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/cursos', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error('API');
        return r.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw Error('Formato');
        setCourses(data);
        setStatus('ready');
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setStatus('error');
      });

    return () => controller.abort();
  }, [attempt]);

  const categories = useMemo(
    () => [...new Set(courses.map((c) => c.category).filter(Boolean))],
    [courses]
  );

  const filtered = useMemo(
    () =>
      courses.filter(
        (c) =>
          (search || !category || c.category === category) &&
          [c.title, c.description, c.category, c.partnerName, c.type].some((v) =>
            normalize(v).includes(normalize(search))
          )
      ),
    [category, courses, search]
  );

  const shown = search || expanded ? filtered : filtered.slice(0, 6);

  return (
    <div className="gc-home">
      <div className="gc-home__container">
        {!search && (
          <>
            <Hero count={status === 'ready' ? courses.length : 0} />

            <div className="gc-home__trust-bar">
              {benefits.map(([n, t, d]) => (
                <article className="gc-home__trust-item" key={n}>
                  <strong>{t}</strong>
                  <span>{d}</span>
                </article>
              ))}
            </div>

            <section className="gc-home__section">
              <span className="gc-home__eyebrow">Áreas destacadas</span>
              <h2 className="gc-home__heading">Explora las ciencias de la salud</h2>
              <p className="gc-home__intro">
                Un inicio más profesional también necesita imágenes reales. Estas áreas ayudan a que GO CAC
                se sienta más confiable, cercana y especializada en formación en salud.
              </p>
              <div className="gc-home__areas">
                {areas.map(([title, desc, image]) => (
                  <Link key={title} to={`/?search=${encodeURIComponent(title)}#catalogo`} className="gc-home__category-card gc-home__category-card--photo">
                    <img src={image} alt={title} className="gc-home__category-photo" />
                    <div className="gc-home__category-body">
                      <div className="gc-home__category-icon">
                        <MedicalIcon kind="medical" />
                      </div>
                      <h3>{title}</h3>
                      <p>{desc}</p>
                      <span className="gc-home__area-link">Explorar →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}

        <section className="gc-home__section" id="catalogo">
          <div className="gc-home__section-header">
            <div>
              <span className="gc-home__eyebrow">Aprendizaje en línea</span>
              <h2 className="gc-home__heading">{search ? `Resultados para “${search}”` : 'Explora nuestro catálogo'}</h2>
            </div>
            {search && <Link to="/#catalogo">Ver todos los cursos →</Link>}
          </div>

          {!search && (
            <div className="gc-home__filters" aria-label="Filtrar por categoría">
              {['', ...categories].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => {
                    setCategory(c);
                    setExpanded(false);
                  }}
                >
                  {c || 'Todos los cursos'}
                </button>
              ))}
            </div>
          )}

          {status === 'loading' ? (
            <p className="gc-home__empty" role="status">Cargando cursos…</p>
          ) : status === 'error' ? (
            <div className="gc-home__empty" role="alert">
              No pudimos cargar el catálogo.{' '}
              <button onClick={() => { setStatus('loading'); setAttempt((a) => a + 1); }}>Reintentar</button>
            </div>
          ) : shown.length ? (
            <>
              <p className="gc-home__count">{filtered.length} cursos disponibles</p>
              <div className="gc-home__featured-grid">
                {shown.map((c) => (
                  <CourseCard key={c._id} course={c} />
                ))}
              </div>
              {!search && filtered.length > 6 && (
                <button className="gc-home-btn gc-home-btn--secondary gc-home__more" onClick={() => setExpanded((v) => !v)}>
                  {expanded ? 'Mostrar menos' : 'Ver todos los cursos'}
                </button>
              )}
            </>
          ) : (
            <p className="gc-home__empty">No encontramos cursos para esta selección.</p>
          )}
        </section>

        {!search && (
          <>
            <section className="gc-home__section">
              <span className="gc-home__eyebrow">Ventajas de GO CAC</span>
              <h2 className="gc-home__heading">Tu desarrollo profesional, a tu ritmo</h2>
              <div className="gc-home__value-grid gc-home__restored-grid">
                {advantages.map(([icon, title, desc]) => (
                  <article key={title} className="gc-home__value-card">
                    <div className="gc-home__value-icon">
                      <MedicalIcon kind={icon} />
                    </div>
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="gc-home__section">
              <span className="gc-home__eyebrow">Comunidad GO CAC</span>
              <h2 className="gc-home__heading">Opiniones de nuestros estudiantes</h2>
              <p className="gc-home__intro">
                Conservamos la sección de reseñas, pero sin inventar testimonios. Dejamos un diseño profesional
                listo para recibir experiencias reales de tu comunidad.
              </p>
              <div className="gc-home__reviews-grid gc-home__restored-grid">
                {reviewCards.map((review) => (
                  <article key={review.title} className="gc-home__review-card gc-home__review-card--photo">
                    <img src={review.image} alt={review.title} className="gc-home__review-photo" />
                    <div className="gc-home__review-content">
                      <div className="gc-home__review-stars" aria-hidden="true">☆ ☆ ☆ ☆ ☆</div>
                      <h3>{review.title}</h3>
                      <p>{review.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="gc-home__section">
              <span className="gc-home__eyebrow">Estamos para orientarte</span>
              <h2 className="gc-home__heading">Preguntas frecuentes</h2>
              <div className="gc-home__faq-list">
                {faqs.map(([q, a]) => (
                  <details key={q}>
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className="gc-home__cta">
              <div>
                <h3>Da el siguiente paso en tu formación.</h3>
                <p>Descubre los cursos disponibles y elige tu próximo objetivo de aprendizaje.</p>
              </div>
              <a href="#catalogo" className="gc-home-btn gc-home-btn--secondary">Explorar cursos →</a>
            </section>
          </>
        )}
      </div>
    </div>
  );
}