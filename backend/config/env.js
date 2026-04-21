'use strict';
require('dotenv').config();

const REQUIRED = ['JWT_SECRET'];

function validateEnv() {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) {
    const msg = `Missing required environment variables: ${missing.join(', ')}`;
    if (process.env.NODE_ENV === 'production') throw new Error(msg);
    console.warn(`[WARN] ${msg} — using insecure defaults for development`);
  }
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.JWT_SECRET === 'smritiyantra_super_secret_key_2024_change_in_production'
  ) {
    throw new Error('JWT_SECRET must be changed before deploying to production');
  }
}

validateEnv();

module.exports = {
  port:    parseInt(process.env.PORT     || '5000', 10),
  nodeEnv: process.env.NODE_ENV          || 'development',
  isDev:   (process.env.NODE_ENV         || 'development') === 'development',
  db: {
    host:     process.env.DB_HOST        || 'localhost',
    port:     parseInt(process.env.DB_PORT || '5432', 10),
    name:     process.env.DB_NAME        || 'smritiyantra',
    user:     process.env.DB_USER        || 'postgres',
    password: process.env.DB_PASSWORD    || 'postgres',
  },
  jwt: {
    secret:    process.env.JWT_SECRET    || 'fallback_secret_CHANGE_IN_PRODUCTION',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  ai: {
    nvidiaKey:        process.env.NVIDIA_API_KEY      || '',
    nvidiaMinimaxKey: process.env.NVIDIA_MINIMAX_KEY  || '',
  },
  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY || '',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};
