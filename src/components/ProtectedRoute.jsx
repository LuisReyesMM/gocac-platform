import React from 'react';
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  // 1. Revisamos si el usuario tiene su "Gafete VIP" (Token) en la memoria
  // Es mucho más seguro revisar el token que solo el nombre
  const token = localStorage.getItem('token');

  // 2. Si NO hay token, lo redirigimos a la página de login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // 3. Si SÍ hay token, le abrimos la puerta y le mostramos el contenido
  return children;
};

export default ProtectedRoute;