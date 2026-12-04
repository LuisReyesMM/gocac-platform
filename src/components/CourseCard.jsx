import { Link } from 'react-router-dom';
import fallback from '../assets/home/course.svg';
export default function CourseCard({ course }) {
  const count = (Array.isArray(course.modulos) ? course.modulos : []).reduce((n,m)=>n+(Array.isArray(m.clases)?m.clases.length:0),0);
  const price = typeof course.price === 'number' && course.price >= 0 ? course.price : null;
  return <Link to={`/curso/${course._id}`} className="gc-course-card">
    <div className="gc-course-card__image-wrap"><img className="gc-course-card__image" src={course.image || fallback} alt="" loading="lazy" onError={e=>{if(e.currentTarget.getAttribute('src')!==fallback)e.currentTarget.src=fallback;}}/><span className="gc-course-card__badge">{course.category || 'Curso online'}</span></div>
    <div className="gc-course-card__body"><div className="gc-course-card__partner-row">{course.partnerName || 'GO CAC'}</div><h3 className="gc-course-card__title">{course.title}</h3><p className="gc-course-card__description">{course.description || 'Consulta el temario del curso.'}</p><div className="gc-course-card__meta"><span>{course.type || 'Curso'}</span>{count>0&&<span>{count} clases</span>}</div><div className="gc-course-card__footer"><strong>{price===null?'Consultar precio':price===0?'Gratis':new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(price)+' MXN'}</strong><span>Ver curso →</span></div></div>
  </Link>;
}