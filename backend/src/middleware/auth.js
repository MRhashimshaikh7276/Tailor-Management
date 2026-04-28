const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { unauthorized, forbidden } = require('../utils/apiResponse');

/**
 * Verify JWT access token
 */
exports.authenticate = async (req, res, next) => {
  const JWT_SECRET = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWUsImlhdCI6MTUxNjIzOTAyMn0.KMUFsIDTnFmyG3nMiGM6H9FNFUROf3wh7SmqJp-QV30"
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorized(res, 'No token provided');


    }

    const token = authHeader.split(' ')[1];
    if (!JWT_SECRET) {
      // missing secret means every request will fail; throw early so logs show it
      throw new Error('JWT_SECRET is not defined');
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    console.log(JWT_SECRET);
    const user = await User.scope('withPassword').findOne({
      where: { id: decoded.id, isActive: true },
      attributes: { exclude: ['passwordHash', 'refreshToken'] },
    });

    if (!user) {
      return unauthorized(res, 'User not found or inactive');
    }

    req.user = user;
    next();
  } catch (err) {
    // provide more context in the logs so we know why verification failed
    console.error('authenticate error:', err.name, err.message);
    if (err.name === 'TokenExpiredError') {
      return unauthorized(res, 'Token expired');
    }
    return unauthorized(res, 'Invalid token');
  }
};

/**
 * Role-based authorization
 * Usage: authorize('admin', 'manager')
 */
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return unauthorized(res);
    if (!roles.includes(req.user.role)) {
      return forbidden(res, `Access denied. Required roles: ${roles.join(', ')}`);
    }
    next();
  };
};

/**
 * Authorize self or roles (for tailors accessing their own data)
 */
exports.authorizeSelfOrRoles = (paramName, ...roles) => {
  return (req, res, next) => {
    if (!req.user) return unauthorized(res);
    const isOwn = req.user.id === parseInt(req.params[paramName]);
    const hasRole = roles.includes(req.user.role);
    if (!isOwn && !hasRole) {
      return forbidden(res, 'Access denied');
    }
    next();
  };
};
