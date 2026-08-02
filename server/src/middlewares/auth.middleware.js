const { verifyToken } = require('../utils/auth');
const { fail } = require('../utils/response');

function requireAuth(req, res, next) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload) return fail(res, 401, 'Unauthorized: missing or invalid token');
  req.user = payload; // { id, name, email, role }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return fail(res, 401, 'Unauthorized');
    if (!roles.includes(req.user.role)) {
      return fail(res, 403, `Forbidden: requires role ${roles.join(' or ')}`);
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
