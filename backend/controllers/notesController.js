'use strict';
const { query } = require('../config/database');
const notesService = require('../services/notesService');
const { ok, fail } = require('../utils/response');

async function generate(req, res, next) {
  try {
    const { dayId } = req.params;
    const dr = await query('SELECT pd.*, lp.subject, lp.language FROM plan_days pd JOIN learning_plans lp ON pd.plan_id=lp.id WHERE pd.id=$1 AND pd.user_id=$2', [dayId, req.user.id]);
    if (!dr.rows.length) return fail(res, 'Day not found', 404);
    const day = dr.rows[0];

    // Return cached notes if they exist
    const existing = await query('SELECT * FROM notes WHERE plan_day_id=$1', [dayId]);
    if (existing.rows.length) {
      await query("UPDATE plan_days SET notes_done=true, current_step=CASE WHEN current_step='notes' THEN 'quiz' ELSE current_step END WHERE id=$1", [dayId]);
      return ok(res, { note: existing.rows[0], cached: true });
    }

    const generated = await notesService.generateNotes({
      subject: day.subject, topic: day.topic,
      planDayId: dayId,
      subtopics: day.subtopics || [],
      videoTitle: day.video_title || '',
      language: day.language || 'English',
    });

    const insR = await query(
      `INSERT INTO notes (plan_day_id,user_id,title,subject,topic,summary,content)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [dayId, req.user.id,
       (generated.title||`${day.subject}: ${day.topic}`).slice(0,500),
       day.subject, day.topic, generated.summary||'',
       JSON.stringify(generated.concepts||[])]
    );
    await query("UPDATE plan_days SET notes_done=true, current_step=CASE WHEN current_step='notes' THEN 'quiz' ELSE current_step END WHERE id=$1", [dayId]);
    return ok(res, { note: insR.rows[0], cached: false }, 'Notes generated', 201);
  } catch (err) { next(err); }
}

async function getByDay(req, res, next) {
  try {
    const r = await query('SELECT * FROM notes WHERE plan_day_id=$1 AND user_id=$2', [req.params.dayId, req.user.id]);
    if (!r.rows.length) return fail(res, 'Notes not found', 404);
    return ok(res, { note: r.rows[0] });
  } catch (err) { next(err); }
}

async function getAll(req, res, next) {
  try {
    const r = await query(
      `SELECT n.*, pd.topic, pd.day_number, lp.subject, lp.goal
       FROM notes n JOIN plan_days pd ON n.plan_day_id=pd.id JOIN learning_plans lp ON pd.plan_id=lp.id
       WHERE n.user_id=$1 ORDER BY n.created_at DESC`, [req.user.id]);
    return ok(res, { notes: r.rows });
  } catch (err) { next(err); }
}

module.exports = { generate, getByDay, getAll };
