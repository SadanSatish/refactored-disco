'use strict';
const { query, withTransaction } = require('../config/database');
const youtubeService = require('../services/youtubeService');
const { ok, fail } = require('../utils/response');

async function getDashboard(req, res, next) {
  try {
    const uid = req.user.id;
    const [ttR, userR, recentR] = await Promise.all([
      query('SELECT * FROM timetable_entries WHERE user_id=$1 ORDER BY day_order ASC', [uid]),
      query('SELECT study_streak, last_active FROM users WHERE id=$1', [uid]),
      query(
        `SELECT DATE(completed_at) AS day, COUNT(*) AS sessions
         FROM study_sessions WHERE user_id=$1 AND completed_at IS NOT NULL
         AND completed_at > NOW() - INTERVAL '90 days'
         GROUP BY DATE(completed_at) ORDER BY day DESC`,
        [uid]
      ),
    ]);

    const timetable  = ttR.rows;
    const userData   = userR.rows[0] || {};
    const heatmap    = recentR.rows;

    if (!timetable.length) {
      return ok(res, { state: 'create_timetable', timetable: [], heatmap, streak: userData.study_streak || 0 });
    }

    const allDone = timetable.every((t) => t.status === 'completed');
    if (allDone) {
      return ok(res, { state: 'all_complete', timetable, heatmap, streak: userData.study_streak || 0 });
    }

    const inProgress = timetable.find((t) => t.status === 'in_progress');
    if (inProgress) {
      const sessR = await query('SELECT * FROM study_sessions WHERE timetable_id=$1', [inProgress.id]);
      return ok(res, {
        state: 'resume', timetable, currentEntry: inProgress,
        session: sessR.rows[0] || null, heatmap, streak: userData.study_streak || 0,
      });
    }

    const nextPending = timetable.find((t) => t.status === 'pending');
    return ok(res, { state: 'start_day', timetable, nextEntry: nextPending, heatmap, streak: userData.study_streak || 0 });
  } catch (err) { next(err); }
}

async function startSession(req, res, next) {
  try {
    const uid = req.user.id;
    const { timetableId } = req.params;

    const teR = await query('SELECT * FROM timetable_entries WHERE id=$1 AND user_id=$2', [timetableId, uid]);
    if (!teR.rows.length) return fail(res, 'Timetable entry not found', 404);
    const entry = teR.rows[0];
    if (entry.status === 'completed') return fail(res, 'This day is already completed', 409);

    // Idempotent: return existing session
    const existR = await query('SELECT * FROM study_sessions WHERE timetable_id=$1', [entry.id]);
    if (existR.rows.length) {
      const videos = await youtubeService.search(entry.subject, entry.topic);
      return ok(res, { session: existR.rows[0], videos, entry });
    }

    // Create session atomically
    const { session } = await withTransaction(async (client) => {
      const ins = await client.query(
        `INSERT INTO study_sessions (user_id, timetable_id, subject, topic, current_step)
         VALUES ($1,$2,$3,$4,'video') RETURNING *`,
        [uid, entry.id, entry.subject, entry.topic]
      );
      await client.query(
        "UPDATE timetable_entries SET status='in_progress', updated_at=NOW() WHERE id=$1",
        [entry.id]
      );
      return { session: ins.rows[0] };
    });

    const videos = await youtubeService.search(entry.subject, entry.topic);
    return ok(res, { session, videos, entry }, 'Session started', 201);
  } catch (err) { next(err); }
}

async function getSession(req, res, next) {
  try {
    const r = await query(
      'SELECT * FROM study_sessions WHERE id=$1 AND user_id=$2',
      [req.params.sessionId, req.user.id]
    );
    if (!r.rows.length) return fail(res, 'Session not found', 404);
    return ok(res, { session: r.rows[0] });
  } catch (err) { next(err); }
}

async function completeVideo(req, res, next) {
  try {
    const { sessionId } = req.params;
    const { videoId, videoTitle, videoUrl } = req.body;

    const r = await query('SELECT * FROM study_sessions WHERE id=$1 AND user_id=$2', [sessionId, req.user.id]);
    if (!r.rows.length) return fail(res, 'Session not found', 404);
    const sess = r.rows[0];
    if (sess.video_completed) return fail(res, 'Video already marked complete', 409);

    const updated = await query(
      `UPDATE study_sessions SET video_completed=true, current_step='notes',
       video_id=$1, video_title=$2, video_url=$3, updated_at=NOW()
       WHERE id=$4 RETURNING *`,
      [videoId || null, videoTitle ? videoTitle.slice(0, 500) : null, videoUrl ? videoUrl.slice(0, 1000) : null, sessionId]
    );
    return ok(res, { session: updated.rows[0] }, 'Video done — notes unlocked');
  } catch (err) { next(err); }
}

async function completeDay(req, res, next) {
  try {
    const { sessionId } = req.params;
    const r = await query('SELECT * FROM study_sessions WHERE id=$1 AND user_id=$2', [sessionId, req.user.id]);
    if (!r.rows.length) return fail(res, 'Session not found', 404);
    const sess = r.rows[0];
    if (!sess.quiz_submitted) return fail(res, 'Complete the quiz before finishing the day', 403);
    if (sess.completed_at)    return fail(res, 'Day already completed', 409);

    await withTransaction(async (client) => {
      await client.query(
        'UPDATE study_sessions SET completed_at=NOW(), updated_at=NOW() WHERE id=$1',
        [sessionId]
      );
      await client.query(
        "UPDATE timetable_entries SET status='completed', locked_at=NOW(), updated_at=NOW() WHERE id=$1",
        [sess.timetable_id]
      );
    });

    return ok(res, {}, 'Day completed and locked');
  } catch (err) { next(err); }
}

module.exports = { getDashboard, startSession, getSession, completeVideo, completeDay };
