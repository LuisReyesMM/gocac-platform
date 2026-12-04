import { Link } from 'react-router-dom';

const HERO_IMAGE = 'https://images.pexels.com/photos/6129507/pexels-photo-6129507.jpeg?auto=compress&cs=tinysrgb&w=1200';

export default function Hero({ count }) {
  const loggedIn = Boolean(localStorage.getItem('token'));

  return (
    <section className="gc-home-hero">
      <div className="gc-home-hero__content">
        <div className="gc-home-hero__eyebrow">GO CAC · Educación en salud</div>
        <h1 className="gc-home-hero__title">Tu futuro en salud comienza aquí.</h1>
        <p className="gc-home-hero__description">
          Amplía tus conocimientos con cursos en línea, una experiencia clara y una plataforma
          profesional enfocada en el crecimiento académico dentro del mundo de la salud.
        </p>

        <div className="gc-home-hero__actions">
          <a href="#catalogo" className="gc-home-btn gc-home-btn--primary">
            Explorar cursos →
          </a>
          <Link
            to={loggedIn ? '/mis-clases' : '/login'}
            className="gc-home-btn gc-home-btn--secondary"
          >
            {loggedIn ? 'Mis clases' : 'Comenzar a aprender'}
          </Link>
        </div>

        <div className="gc-home-hero__highlights">
          <span>{count > 0 ? `${count} cursos disponibles` : 'Catálogo en crecimiento'}</span>
          <span>Formación continua</span>
          <span>Aprendizaje flexible</span>
        </div>
      </div>

      <div className="gc-home-hero__media">
        <img
          className="gc-home-hero__photo"
          src={HERO_IMAGE}
          alt="Profesionales del área de la salud estudiando con apoyo digital"
        />

        <div className="gc-home-hero__badge gc-home-hero__badge--top">
          <strong>Aprendizaje online</strong>
          <span>Diseño claro y experiencia profesional</span>
        </div>

        <div className="gc-home-hero__badge gc-home-hero__badge--bottom">
          <strong>Confianza y formación</strong>
          <span>Ideal para estudiantes y profesionales de la salud</span>
        </div>
      </div>
    </section>
  );
}