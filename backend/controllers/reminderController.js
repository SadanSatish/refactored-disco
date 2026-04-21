'use strict';
const { query } = require('../config/database');
const { ok, fail } = require('../utils/response');

async function getAll(req, res, next) {
  try {
    const r = await query(
      `SELECT r.*, pd.topic AS day_topic, pd.day_number
       FROM reminders r
       LEFT JOIN plan_days pd ON r.plan_day_id=pd.id
       WHERE r.user_id=$1 ORDER BY r.remind_at ASC`,
      [req.user.id]
    );
    return ok(res, { reminders: r.rows });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { title, message, remind_at, plan_day_id } = req.body;
    if (!title?.trim())  return fail(res, 'title is required');
    if (!remind_at)      return fail(res, 'remind_at is required');
    const dt = new Date(remind_at);
    if (isNaN(dt.getTime())) return fail(res, 'remind_at must be a valid ISO date');

    const r = await query(
      `INSERT INTO reminders (user_id, plan_day_id, title, message, remind_at)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.user.id, plan_day_id || null, title.trim(), message?.trim() || null, dt.toISOString()]
    );
    return ok(res, { reminder: r.rows[0] }, 'Reminder created', 201);
  } catch (err) { next(err); }
}

async function markDone(req, res, next) {
  try {
    const r = await query(
      'UPDATE reminders SET is_done=true WHERE id=$1 AND user_id=$2 RETURNING *',
      [req.params.id, req.user.id]
    );
    if (!r.rows.length) return fail(res, 'Reminder not found', 404);
    return ok(res, { reminder: r.rows[0] });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const r = await query(
      'DELETE FROM reminders WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!r.rows.length) return fail(res, 'Reminder not found', 404);
    return ok(res, {}, 'Reminder deleted');
  } catch (err) { next(err); }
}

module.exports = { getAll, create, markDone, remove };
