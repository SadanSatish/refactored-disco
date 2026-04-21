'use strict';
const { query } = require('../config/database');
const { ok, fail } = require('../utils/response');
const logger = require('../utils/logger');

async function requireAdmin(req, res, next) {
  try {
    // Fast path: role already in JWT
    const jwtRole = req.user?.role;
    if (['admin','superadmin'].includes(jwtRole)) return next();
    // Fallback: verify from DB (handles role changes after token issue)
    const r = await query('SELECT role, status FROM users WHERE id=$1', [req.user.id]);
    if (!r.rows.length || r.rows[0].status === 'suspended')
      return fail(res, 'Account suspended or not found', 403);
    if (!['admin','superadmin'].includes(r.rows[0].role))
      return fail(res, 'Admin access required', 403);
    next();
  } catch (err) { next(err); }
}

async function getStats(req, res, next) {
  try {
    const [usersR, plansR, notesR, quizR, activeR, practiceR, weeklyR] = await Promise.all([
      query('SELECT COUNT(*) AS total, COUNT(CASE WHEN status=$1 THEN 1 END) AS active FROM users', ['active']),
      query('SELECT COUNT(*) AS total, COUNT(CASE WHEN status=$1 THEN 1 END) AS active FROM learning_plans', ['active']),
      query('SELECT COUNT(*) AS total FROM notes'),
      query('SELECT COUNT(*) AS total, ROUND(AVG(score),1) AS avg_score FROM quiz_submissions'),
      query("SELECT COUNT(DISTINCT user_id) AS count FROM plan_days WHERE completed_at > NOW() - INTERVAL '24 hours'"),
      query('SELECT COUNT(*) AS total FROM practice_attempts'),
      query("SELECT COUNT(DISTINCT user_id) AS count FROM plan_days WHERE completed_at > NOW() - INTERVAL '7 days'"),
    ]);
    return ok(res, {
      users:        { total: +usersR.rows[0].total, active: +usersR.rows[0].active },
      plans:        { total: +plansR.rows[0].total, active: +plansR.rows[0].active },
      notes:        { total: +notesR.rows[0].total },
      quizAttempts: { total: +quizR.rows[0].total, avgScore: +quizR.rows[0].avg_score || 0 },
      dailyActive:  +activeR.rows[0].count,
      practiceAttempts: +practiceR.rows[0].total,
      weeklyActive: +weeklyR.rows[0].count,
    });
  } catch (err) { next(err); }
}

async function getUsers(req, res, next) {
  try {
    const { search='', page=1, limit=20, role='', status='' } = req.query;
    const offset = (page-1)*limit;
    let whereClause = 'WHERE (name ILIKE $1 OR email ILIKE $1)';
    const params = [`%${search}%`];
    
    if (role) {
      whereClause += ` AND role=$${params.length + 1}`;
      params.push(role);
    }
    if (status) {
      whereClause += ` AND status=$${params.length + 1}`;
      params.push(status);
    }
    
    params.push(limit, offset);
    const r = await query(
      `SELECT u.id,u.name,u.email,u.role,u.status,u.study_streak,u.last_active,u.created_at,
       COUNT(DISTINCT lp.id) AS plan_count,
       COUNT(DISTINCT CASE WHEN pd.is_completed=true THEN pd.id END) AS completed_days
       FROM users u
       LEFT JOIN learning_plans lp ON u.id=lp.user_id
       LEFT JOIN plan_days pd ON lp.id=pd.plan_id
       ${whereClause}
       GROUP BY u.id
       ORDER BY u.created_at DESC LIMIT $${params.length-1} OFFSET $${params.length}`,
      params
    );
    const total = await query(`SELECT COUNT(*) FROM users ${whereClause}`, params.slice(0, -2));
    return ok(res, { users: r.rows, total: +total.rows[0].count, page: +page, limit: +limit });
  } catch (err) { next(err); }
}

async function getUserDetails(req, res, next) {
  try {
    const userR = await query(
      `SELECT id,name,email,role,status,language,goals,study_streak,last_active,created_at,updated_at
       FROM users WHERE id=$1`,
      [req.params.id]
    );
    if (!userR.rows.length) return fail(res, 'User not found', 404);

    const [plansR, progressR, quizR, notesR] = await Promise.all([
      query('SELECT * FROM learning_plans WHERE user_id=$1 ORDER BY created_at DESC LIMIT 10', [req.params.id]),
      query('SELECT * FROM progress WHERE user_id=$1', [req.params.id]),
      query('SELECT COUNT(*) AS total, ROUND(AVG(score),1) AS avg FROM quiz_submissions WHERE user_id=$1', [req.params.id]),
      query('SELECT COUNT(*) AS total FROM notes WHERE user_id=$1', [req.params.id]),
    ]);

    return ok(res, {
      user: userR.rows[0],
      plans: plansR.rows,
      progress: progressR.rows[0] || {},
      quizStats: { total: +quizR.rows[0].total, avgScore: +quizR.rows[0].avg || 0 },
      notesCount: +notesR.rows[0].total,
    });
  } catch (err) { next(err); }
}

async function updateUser(req, res, next) {
  try {
    const { role, status } = req.body;
    const r = await query(
      'UPDATE users SET role=COALESCE($1,role), status=COALESCE($2,status), updated_at=NOW() WHERE id=$3 RETURNING id,name,email,role,status',
      [role||null, status||null, req.params.id]
    );
    if (!r.rows.length) return fail(res, 'User not found', 404);
    await logAction(req.user.id, `Updated user ${req.params.id}: role=${role}, status=${status}`);
    return ok(res, { user: r.rows[0] }, 'User updated');
  } catch (err) { next(err); }
}

async function deleteUser(req, res, next) {
  try {
    const r = await query('DELETE FROM users WHERE id=$1 RETURNING id,email', [req.params.id]);
    if (!r.rows.length) return fail(res, 'User not found', 404);
    await logAction(req.user.id, `Deleted user ${r.rows[0].email}`);
    return ok(res, {}, 'User deleted');
  } catch (err) { next(err); }
}

async function getPlans(req, res, next) {
  try {
    const { page=1, limit=20, status='', search='' } = req.query;
    const offset = (page-1)*limit;
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (status) {
      whereClause += ` AND lp.status=$${params.length + 1}`;
      params.push(status);
    }
    if (search) {
      whereClause += ` AND (u.name ILIKE $${params.length + 1} OR u.email ILIKE $${params.length + 1} OR lp.subject ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }
    
    params.push(limit, offset);
    const r = await query(
      `SELECT lp.*, u.name AS user_name, u.email AS user_email,
       COUNT(CASE WHEN pd.is_completed=true THEN 1 END) AS completed_days
       FROM learning_plans lp 
       JOIN users u ON lp.user_id=u.id
       LEFT JOIN plan_days pd ON lp.id=pd.plan_id
       ${whereClause}
       GROUP BY lp.id, u.id
       ORDER BY lp.created_at DESC LIMIT $${params.length-1} OFFSET $${params.length}`,
      params
    );
    const total = await query(`SELECT COUNT(*) FROM learning_plans lp JOIN users u ON lp.user_id=u.id ${whereClause}`, params.slice(0, -2));
    return ok(res, { plans: r.rows, total: +total.rows[0].count, page: +page, limit: +limit });
  } catch (err) { next(err); }
}

async function getPlanDetails(req, res, next) {
  try {
    const planR = await query(
      `SELECT lp.*, u.name AS user_name, u.email AS user_email
       FROM learning_plans lp JOIN users u ON lp.user_id=u.id
       WHERE lp.id=$1`,
      [req.params.id]
    );
    if (!planR.rows.length) return fail(res, 'Plan not found', 404);

    const daysR = await query(
      'SELECT * FROM plan_days WHERE plan_id=$1 ORDER BY day_number',
      [req.params.id]
    );

    return ok(res, { plan: planR.rows[0], days: daysR.rows });
  } catch (err) { next(err); }
}

async function deletePlan(req, res, next) {
  try {
    const r = await query('DELETE FROM learning_plans WHERE id=$1 RETURNING id,subject', [req.params.id]);
    if (!r.rows.length) return fail(res, 'Plan not found', 404);
    await logAction(req.user.id, `Deleted plan ${req.params.id}: ${r.rows[0].subject}`);
    return ok(res, {}, 'Plan deleted');
  } catch (err) { next(err); }
}

async function regeneratePlan(req, res, next) {
  try {
    // Delete existing plan days
    await query('DELETE FROM plan_days WHERE plan_id=$1', [req.params.id]);
    await logAction(req.user.id, `Regenerated plan ${req.params.id}`);
    return ok(res, {}, 'Plan cleared - user must regenerate');
  } catch (err) { next(err); }
}

async function getNotes(req, res, next) {
  try {
    const { page=1, limit=20, search='' } = req.query;
    const offset = (page-1)*limit;
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (search) {
      whereClause += ` AND (n.title ILIKE $${params.length + 1} OR n.topic ILIKE $${params.length + 1} OR u.name ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }
    
    params.push(limit, offset);
    const r = await query(
      `SELECT n.*, u.name AS user_name, u.email AS user_email
       FROM notes n JOIN users u ON n.user_id=u.id
       ${whereClause}
       ORDER BY n.created_at DESC LIMIT $${params.length-1} OFFSET $${params.length}`,
      params
    );
    const total = await query(`SELECT COUNT(*) FROM notes n JOIN users u ON n.user_id=u.id ${whereClause}`, params.slice(0, -2));
    return ok(res, { notes: r.rows, total: +total.rows[0].count, page: +page, limit: +limit });
  } catch (err) { next(err); }
}

async function deleteNote(req, res, next) {
  try {
    const r = await query('DELETE FROM notes WHERE id=$1 RETURNING id,title', [req.params.id]);
    if (!r.rows.length) return fail(res, 'Note not found', 404);
    await logAction(req.user.id, `Deleted note ${req.params.id}: ${r.rows[0].title}`);
    return ok(res, {}, 'Note deleted');
  } catch (err) { next(err); }
}

async function regenerateNote(req, res, next) {
  try {
    await query('DELETE FROM notes WHERE id=$1', [req.params.id]);
    await logAction(req.user.id, `Regenerated note ${req.params.id}`);
    return ok(res, {}, 'Note cleared - user must regenerate');
  } catch (err) { next(err); }
}

async function getQuizAnalytics(req, res, next) {
  try {
    const [overallR, topUsersR, avgByDayR, difficultyR] = await Promise.all([
      query('SELECT COUNT(*) AS total, ROUND(AVG(score),1) AS avg_score, SUM(correct_count) AS total_correct, SUM(total_count) AS total_questions FROM quiz_submissions'),
      query(`SELECT u.name, u.email, COUNT(qs.id) AS attempts, ROUND(AVG(qs.score),1) AS avg_score
             FROM quiz_submissions qs JOIN users u ON qs.user_id=u.id
             GROUP BY u.id ORDER BY avg_score DESC LIMIT 10`),
      query(`SELECT DATE(submitted_at) AS date, COUNT(*) AS attempts, ROUND(AVG(score),1) AS avg_score
             FROM quiz_submissions WHERE submitted_at > NOW() - INTERVAL '30 days'
             GROUP BY DATE(submitted_at) ORDER BY date DESC LIMIT 30`),
      query(`SELECT difficulty, COUNT(*) AS count FROM quiz_questions GROUP BY difficulty`),
    ]);

    return ok(res, {
      overall: overallR.rows[0],
      topUsers: topUsersR.rows,
      dailyAverage: avgByDayR.rows,
      byDifficulty: difficultyR.rows,
    });
  } catch (err) { next(err); }
}

async function getReports(req, res, next) {
  try {
    const [engagementR, completionR, retentionR] = await Promise.all([
      query(`SELECT DATE(completed_at) AS date, COUNT(DISTINCT user_id) AS active_users, COUNT(*) AS completed_days
             FROM plan_days WHERE completed_at > NOW() - INTERVAL '30 days'
             GROUP BY DATE(completed_at) ORDER BY date DESC`),
      query(`SELECT u.name, u.email, COUNT(pd.id) AS total_days, 
             COUNT(CASE WHEN pd.is_completed THEN 1 END) AS completed_days,
             ROUND(COUNT(CASE WHEN pd.is_completed THEN 1 END)::numeric / NULLIF(COUNT(pd.id), 0) * 100, 1) AS completion_rate
             FROM users u LEFT JOIN plan_days pd ON u.id=pd.user_id
             GROUP BY u.id HAVING COUNT(pd.id) > 0 ORDER BY completion_rate DESC LIMIT 20`),
      query(`SELECT COUNT(CASE WHEN last_active > NOW() - INTERVAL '7 days' THEN 1 END) AS week_7,
             COUNT(CASE WHEN last_active > NOW() - INTERVAL '14 days' THEN 1 END) AS week_14,
             COUNT(CASE WHEN last_active > NOW() - INTERVAL '30 days' THEN 1 END) AS week_30
             FROM users`),
    ]);

    return ok(res, {
      engagement: engagementR.rows,
      completion: completionR.rows,
      retention: retentionR.rows[0],
    });
  } catch (err) { next(err); }
}

async function getLogs(req, res, next) {
  try {
    const { level='', limit=200 } = req.query;
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (level) {
      whereClause += ` AND level=$${params.length + 1}`;
      params.push(level);
    }
    
    params.push(limit);
    const r = await query(
      `SELECT * FROM system_logs ${whereClause} ORDER BY created_at DESC LIMIT $${params.length}`,
      params
    );
    return ok(res, { logs: r.rows });
  } catch (err) { next(err); }
}

async function clearLogs(req, res, next) {
  try {
    await query("DELETE FROM system_logs WHERE created_at < NOW() - INTERVAL '30 days'");
    await logAction(req.user.id, 'Cleared old system logs');
    return ok(res, {}, 'Old logs cleared');
  } catch (err) { next(err); }
}

async function logAction(userId, message) {
  try {
    await query(
      'INSERT INTO system_logs (level, message, user_id, context) VALUES ($1, $2, $3, $4)',
      ['info', message, userId, JSON.stringify({ source: 'admin' })]
    );
  } catch (err) {
    logger.error('Failed to log admin action:', err.message);
  }
}

module.exports = { 
  requireAdmin, getStats, getUsers, getUserDetails, updateUser, deleteUser, 
  getPlans, getPlanDetails, deletePlan, regeneratePlan,
  getNotes, deleteNote, regenerateNote,
  getQuizAnalytics, getReports, getLogs, clearLogs 
};
