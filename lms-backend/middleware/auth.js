const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function authenticate(req, res, next) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') || '');
  if (!match) return res.status(401).json({ error: 'Inicia sesión' });
  let claims;
  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o expirada' });
  }
  if (typeof claims.id !== 'string' || !/^[a-f\d]{24}$/i.test(claims.id)) {
    return res.status(401).json({ error: 'Sesión inválida' });
  }
  try {
    req.user = await User.findById(claims.id).select('nombre email rol cursosComprados progreso');
    if (!req.user) return res.status(401).json({ error: 'Usuario no encontrado' });
    next();
  } catch (error) { next(error); }
}
function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) return res.status(403).json({ error: 'Permisos insuficientes' });
    next();
  };
}
module.exports = { authenticate, allowRoles };
