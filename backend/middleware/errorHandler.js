'use strict';
const logger = require('../utils/logger');
const env = require('../config/env');

module.exports = function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error';

  logger.error(`[${req.method}] ${req.path} → ${status}: ${err.message}`);

  const body = { success: false, message };
  if (env.isDev && status >= 500) {
    body.stack = err.stack;
  }
  res.status(status).json(body);
};
