'use strict';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const env = require('../config/env');
const { ok, fail } = require('../utils/response');

function signToken(user) {
  return jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role || 'student' }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password, language = 'English', goals = '' } = req.body;
    const existing = await query('SELECT id FROM users WHERE email=$1', [email.toLowerCase()]);
    if (existing.rows.length) return fail(res, 'Email already registered', 409);

    const hash = await bcrypt.hash(password, 12);
    const ins = await query(
      `INSERT INTO users (name, email, password_hash, language, goals, last_active)
       VALUES ($1,$2,$3,$4,$5,NOW()) RETURNING id, name, email, language, goals, role, status, created_at`,
      [name.trim(), email.toLowerCase(), hash, language, goals]
    );
    const user = ins.rows[0];
    return ok(res, { token: signToken(user), user }, 'Registered successfully', 201);
  } catch (err) { next(err); }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await query(
      'SELECT id, name, email, password_hash, language, goals, study_streak, last_active, role, status FROM users WHERE email=$1',
      [email.toLowerCase()]
    );
    const user = result.rows[0];
    if (!user) return fail(res, 'Invalid email or password', 401);

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return fail(res, 'Invalid email or password', 401);

    // Update streak and last_active
    const lastActive = user.last_active ? new Date(user.last_active) : null;
    const now = new Date();
    let streak = user.study_streak || 0;
    if (lastActive) {
      const diffDays = Math.floor((now - lastActive) / 86400000);
      if (diffDays === 1) streak += 1;
      else if (diffDays > 1) streak = 1;
    } else {
      streak = 1;
    }
    await query('UPDATE users SET last_active=NOW(), study_streak=$1, updated_at=NOW() WHERE id=$2', [streak, user.id]);

    const { password_hash, ...safeUser } = user;
    return ok(res, { token: signToken(user), user: { ...safeUser, study_streak: streak } }, 'Login successful');
  } catch (err) { next(err); }
}

async function getMe(req, res, next) {
  try {
    const result = await query(
      'SELECT id, name, email, language, goals, study_streak, last_active, created_at, role, status FROM users WHERE id=$1',
      [req.user.id]
    );
    if (!result.rows.length) return fail(res, 'User not found', 404);
    return ok(res, { user: result.rows[0] });
  } catch (err) { next(err); }
}

async function updateProfile(req, res, next) {
  try {
    const { name, language, goals } = req.body;
    const r = await query(
      `UPDATE users SET name=COALESCE($1,name), language=COALESCE($2,language),
       goals=COALESCE($3,goals), updated_at=NOW() WHERE id=$4
       RETURNING id, name, email, language, goals, study_streak`,
      [name?.trim() || null, language || null, goals || null, req.user.id]
    );
    return ok(res, { user: r.rows[0] }, 'Profile updated');
  } catch (err) { next(err); }
}

module.exports = { register, login, getMe, updateProfile };
