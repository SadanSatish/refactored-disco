'use strict';
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { fail } = require('../utils/response');

module.exports = function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return fail(res, 'Authentication required', 401);

  try {
    req.user = jwt.verify(token, env.jwt.secret);
    next();
  } catch {
    return fail(res, 'Invalid or expired token', 401);
  }
};
