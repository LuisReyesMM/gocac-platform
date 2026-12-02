import { Navigate } from 'react-router-dom';
export default function ProtectedRoute({ children, roles }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(localStorage.getItem('rolUsuario'))) return <Navigate to="/" replace />;
  return children;
}
