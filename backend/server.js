'use strict';
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const env          = require('./config/env');
const logger       = require('./utils/logger');
const { connectDB, initSchema } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(morgan(env.isDev ? 'dev' : 'combined', { stream: { write: m => logger.info(m.trim()) } }));
app.use(apiLimiter);

// Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/planner',   require('./routes/planner'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/notes',     require('./routes/notes'));
app.use('/api/quiz',      require('./routes/quiz'));
app.use('/api/practice',  require('./routes/practice'));
app.use('/api/reminders', require('./routes/reminders'));
app.use('/api/download',  require('./routes/download'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/admin',     require('./routes/admin'));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

async function boot() {
  try {
    await connectDB();
    await initSchema();
    app.listen(env.port, () => logger.info(`SmritiYantra on http://localhost:${env.port}`));
  } catch (err) {
    logger.error(`Boot failed: ${err.message}`);
    process.exit(1);
  }
}
boot();
