const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');

// 401 unless the request carries a valid "Authorization: Bearer <token>" header
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please log in.');

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new HttpError(401, 'Your session has expired. Please log in again.');
    }

    // Load the user so a deleted user or a changed role takes effect immediately
    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, 'Please log in.');

    req.user = { id: user._id.toString(), username: user.username, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

// 403 unless the logged-in user has one of the given roles (use after requireAuth)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You do not have permission to do that.'));
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
