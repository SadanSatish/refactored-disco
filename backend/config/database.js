'use strict';
const { Pool } = require('pg');
const env = require('./env');
const logger = require('../utils/logger');

const pool = new Pool({
  host: env.db.host, port: env.db.port, database: env.db.name,
  user: env.db.user, password: env.db.password,
  max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => logger.error('Idle DB client error:', err.message));

async function query(text, params) {
  try { return await pool.query(text, params); }
  catch (err) { logger.error(`DB error: ${err.message} | ${text.slice(0,80)}`); throw err; }
}

async function withTransaction(cb) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await cb(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally { client.release(); }
}

async function connectDB() {
  await pool.query('SELECT 1');
  logger.info('PostgreSQL connected');
}

async function initSchema() {
  // Run migrations for existing databases that have an older schema
  await pool.query(`
    -- users: add role and status columns
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'student';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    -- learning_plans: add subject, total_days, completed_days; fix hours_per_day type
    ALTER TABLE learning_plans ADD COLUMN IF NOT EXISTS subject VARCHAR(200) DEFAULT '';
    ALTER TABLE learning_plans ADD COLUMN IF NOT EXISTS total_days INTEGER DEFAULT 0;
    ALTER TABLE learning_plans ADD COLUMN IF NOT EXISTS completed_days INTEGER DEFAULT 0;
    ALTER TABLE learning_plans ALTER COLUMN hours_per_day TYPE DECIMAL(4,1) USING hours_per_day::DECIMAL(4,1);
    CREATE INDEX IF NOT EXISTS idx_lp_user ON learning_plans(user_id);

    -- plan_days: add missing columns from new schema
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS user_id INTEGER;
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS subtopics JSONB DEFAULT '[]';
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS video_id VARCHAR(30);
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS video_title VARCHAR(500);
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS current_step VARCHAR(30) DEFAULT 'video';
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS video_done BOOLEAN DEFAULT FALSE;
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS notes_done BOOLEAN DEFAULT FALSE;
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS quiz_done BOOLEAN DEFAULT FALSE;
    ALTER TABLE plan_days ADD COLUMN IF NOT EXISTS practice_done BOOLEAN DEFAULT FALSE;
    CREATE INDEX IF NOT EXISTS idx_pd_plan ON plan_days(plan_id, day_number);
    CREATE INDEX IF NOT EXISTS idx_pd_user ON plan_days(user_id);

    -- notes: add plan_day_id for new system, make session_id nullable
    ALTER TABLE notes ADD COLUMN IF NOT EXISTS plan_day_id INTEGER;
    ALTER TABLE notes ADD COLUMN IF NOT EXISTS is_cached BOOLEAN DEFAULT FALSE;
    ALTER TABLE notes ALTER COLUMN session_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_notes_plan_day ON notes(plan_day_id) WHERE plan_day_id IS NOT NULL;

    -- quiz_questions: add plan_day_id and missing fields, make session_id nullable
    ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS plan_day_id INTEGER;
    ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS question_type VARCHAR(20) DEFAULT 'mcq';
    ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS correct_answer TEXT;
    ALTER TABLE quiz_questions ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20) DEFAULT 'medium';
    ALTER TABLE quiz_questions ALTER COLUMN session_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_qq_day ON quiz_questions(plan_day_id);

    -- quiz_submissions: add plan_day_id, make session_id nullable
    ALTER TABLE quiz_submissions ADD COLUMN IF NOT EXISTS plan_day_id INTEGER;
    ALTER TABLE quiz_submissions ALTER COLUMN session_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_qs_day ON quiz_submissions(plan_day_id);

    -- practice_questions: add plan_day_id and missing fields, make session_id nullable
    ALTER TABLE practice_questions ADD COLUMN IF NOT EXISTS plan_day_id INTEGER;
    ALTER TABLE practice_questions ADD COLUMN IF NOT EXISTS hints JSONB DEFAULT '[]';
    ALTER TABLE practice_questions ADD COLUMN IF NOT EXISTS solution TEXT;
    ALTER TABLE practice_questions ADD COLUMN IF NOT EXISTS solution_steps JSONB DEFAULT '[]';
    ALTER TABLE practice_questions ADD COLUMN IF NOT EXISTS topic_tag VARCHAR(200);
    ALTER TABLE practice_questions ALTER COLUMN session_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_pq_day ON practice_questions(plan_day_id);

    -- progress: add missing columns
    ALTER TABLE progress ADD COLUMN IF NOT EXISTS total_days INTEGER DEFAULT 0;
    ALTER TABLE progress ADD COLUMN IF NOT EXISTS strong_topics JSONB DEFAULT '[]';
    ALTER TABLE progress ADD COLUMN IF NOT EXISTS total_study_minutes INTEGER DEFAULT 0;
    ALTER TABLE progress ADD COLUMN IF NOT EXISTS last_study_date DATE;

    -- reminders: add plan_day_id and message; make legacy columns nullable/add defaults
    ALTER TABLE reminders ADD COLUMN IF NOT EXISTS plan_day_id INTEGER;
    ALTER TABLE reminders ADD COLUMN IF NOT EXISTS message TEXT;
    ALTER TABLE reminders ADD COLUMN IF NOT EXISTS remind_at TIMESTAMPTZ;
    ALTER TABLE reminders ADD COLUMN IF NOT EXISTS is_done BOOLEAN DEFAULT FALSE;
    ALTER TABLE reminders ALTER COLUMN scheduled_at DROP NOT NULL;
    ALTER TABLE reminders ALTER COLUMN created_at SET DEFAULT NOW();
    ALTER TABLE reminders ALTER COLUMN updated_at SET DEFAULT NOW();
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(191) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'student',
      status VARCHAR(20) DEFAULT 'active',
      language VARCHAR(50) DEFAULT 'English',
      goals TEXT,
      study_streak INTEGER DEFAULT 0,
      last_active TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    CREATE TABLE IF NOT EXISTS learning_plans (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      goal VARCHAR(500) NOT NULL,
      subject VARCHAR(200) NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      hours_per_day DECIMAL(4,1) NOT NULL DEFAULT 2,
      level VARCHAR(30) NOT NULL DEFAULT 'Beginner',
      language VARCHAR(50) DEFAULT 'English',
      status VARCHAR(20) DEFAULT 'active',
      total_days INTEGER DEFAULT 0,
      completed_days INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_lp_user ON learning_plans(user_id);

    CREATE TABLE IF NOT EXISTS plan_days (
      id SERIAL PRIMARY KEY,
      plan_id INTEGER NOT NULL REFERENCES learning_plans(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL,
      date DATE NOT NULL,
      topic VARCHAR(500) NOT NULL,
      subtopics JSONB DEFAULT '[]',
      estimated_minutes INTEGER DEFAULT 60,
      video_url VARCHAR(1000),
      video_id VARCHAR(30),
      video_title VARCHAR(500),
      is_completed BOOLEAN DEFAULT FALSE,
      completed_at TIMESTAMPTZ,
      current_step VARCHAR(30) DEFAULT 'video',
      video_done BOOLEAN DEFAULT FALSE,
      notes_done BOOLEAN DEFAULT FALSE,
      quiz_done BOOLEAN DEFAULT FALSE,
      practice_done BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(plan_id, day_number)
    );
    CREATE INDEX IF NOT EXISTS idx_pd_plan ON plan_days(plan_id, day_number);
    CREATE INDEX IF NOT EXISTS idx_pd_user ON plan_days(user_id);
    CREATE INDEX IF NOT EXISTS idx_pd_completed_at ON plan_days(completed_at DESC);

    CREATE TABLE IF NOT EXISTS notes (
      id SERIAL PRIMARY KEY,
      plan_day_id INTEGER REFERENCES plan_days(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(500) NOT NULL,
      subject VARCHAR(200),
      topic VARCHAR(500),
      summary TEXT,
      content JSONB DEFAULT '[]',
      is_cached BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(plan_day_id)
    );
    CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id SERIAL PRIMARY KEY,
      plan_day_id INTEGER REFERENCES plan_days(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question TEXT NOT NULL,
      question_type VARCHAR(20) DEFAULT 'mcq',
      options JSONB DEFAULT '[]',
      correct_index INTEGER,
      correct_answer TEXT,
      explanation TEXT,
      difficulty VARCHAR(20) DEFAULT 'medium',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_qq_day ON quiz_questions(plan_day_id);

    CREATE TABLE IF NOT EXISTS quiz_submissions (
      id SERIAL PRIMARY KEY,
      plan_day_id INTEGER REFERENCES plan_days(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      answers JSONB DEFAULT '[]',
      score DECIMAL(5,2) NOT NULL,
      correct_count INTEGER NOT NULL,
      total_count INTEGER NOT NULL,
      submitted_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS practice_questions (
      id SERIAL PRIMARY KEY,
      plan_day_id INTEGER REFERENCES plan_days(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question TEXT NOT NULL,
      difficulty VARCHAR(20) DEFAULT 'medium',
      hints JSONB DEFAULT '[]',
      solution TEXT,
      solution_steps JSONB DEFAULT '[]',
      topic_tag VARCHAR(200),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_pq_day ON practice_questions(plan_day_id);

    CREATE TABLE IF NOT EXISTS practice_attempts (
      id SERIAL PRIMARY KEY,
      question_id INTEGER REFERENCES practice_questions(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_answer TEXT,
      is_correct BOOLEAN,
      hints_used INTEGER DEFAULT 0,
      attempted_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS progress (
      id SERIAL PRIMARY KEY,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      completed_days INTEGER DEFAULT 0,
      total_days INTEGER DEFAULT 0,
      quiz_avg DECIMAL(5,2) DEFAULT 0,
      weak_topics JSONB DEFAULT '[]',
      strong_topics JSONB DEFAULT '[]',
      streak INTEGER DEFAULT 0,
      total_study_minutes INTEGER DEFAULT 0,
      last_study_date DATE,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_day_id INTEGER REFERENCES plan_days(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      message TEXT,
      remind_at TIMESTAMPTZ NOT NULL,
      is_done BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_reminders_remind_at ON reminders(remind_at);

    CREATE TABLE IF NOT EXISTS system_logs (
      id SERIAL PRIMARY KEY,
      level VARCHAR(10) NOT NULL,
      message TEXT NOT NULL,
      user_id INTEGER,
      context JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_logs_created ON system_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_logs_level ON system_logs(level);
  `);
  logger.info('Database schema ready');
}

module.exports = { pool, query, withTransaction, connectDB, initSchema };
/* Schema extension is handled in initSchema — no changes needed to exports */
