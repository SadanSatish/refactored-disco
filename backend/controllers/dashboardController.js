'use strict';
const { query } = require('../config/database');
const { ok } = require('../utils/response');

async function getDashboard(req, res, next) {
  try {
    const uid = req.user.id;

    const [planR, progressR, userR, heatmapR] = await Promise.all([
      query("SELECT * FROM learning_plans WHERE user_id=$1 AND status='active' ORDER BY created_at DESC LIMIT 1", [uid]),
      query('SELECT * FROM progress WHERE user_id=$1', [uid]),
      query('SELECT study_streak, last_active, name FROM users WHERE id=$1', [uid]),
      query(
        `SELECT DATE(completed_at) AS day, COUNT(*) AS count
         FROM plan_days WHERE user_id=$1 AND is_completed=true AND completed_at > NOW() - INTERVAL '90 days'
         GROUP BY DATE(completed_at) ORDER BY day`, [uid]
      ),
    ]);

    if (!planR.rows.length) {
      return ok(res, { state: 'no_plan', plan: null, progress: null, todayDay: null, heatmap: [] });
    }

    const plan     = planR.rows[0];
    const progress = progressR.rows[0] || { completed_days: 0, total_days: plan.total_days, quiz_avg: 0, streak: 0 };
    const userData = userR.rows[0] || {};

    // Find today's day or next incomplete day
    const today = new Date().toISOString().split('T')[0];
    const daysR = await query(
      'SELECT * FROM plan_days WHERE plan_id=$1 ORDER BY day_number',
      [plan.id]
    );
    const days = daysR.rows;

    let todayDay = days.find(d => d.date === today);
    if (!todayDay) todayDay = days.find(d => !d.is_completed);

    const completedCount = days.filter(d => d.is_completed).length;
    const completionPct  = days.length ? Math.round((completedCount / days.length) * 100) : 0;

    // Recent completed days for activity
    const recentDays = days.filter(d => d.is_completed).slice(-5).reverse();

    return ok(res, {
      state: 'has_plan',
      plan,
      todayDay,
      progress: { ...progress, completed_days: completedCount, completion_pct: completionPct },
      streak: userData.study_streak || 0,
      heatmap: heatmapR.rows,
      recentDays,
      totalDays: days.length,
    });
  } catch (err) { next(err); }
}

async function getProgress(req, res, next) {
  try {
    const uid = req.user.id;
    const [progressR, planR, subR, heatmapR] = await Promise.all([
      query('SELECT * FROM progress WHERE user_id=$1', [uid]),
      query("SELECT * FROM learning_plans WHERE user_id=$1 AND status='active' LIMIT 1", [uid]),
      query(`SELECT qs.score, pd.topic FROM quiz_submissions qs JOIN plan_days pd ON qs.plan_day_id=pd.id WHERE qs.user_id=$1`, [uid]),
      query(`SELECT DATE(completed_at) AS day, COUNT(*) AS count FROM plan_days WHERE user_id=$1 AND is_completed=true AND completed_at > NOW()-INTERVAL '90 days' GROUP BY DATE(completed_at) ORDER BY day`, [uid]),
    ]);

    const scores = subR.rows;
    const avgScore = scores.length ? Math.round(scores.reduce((a,b) => a + parseFloat(b.score), 0) / scores.length) : 0;

    // Weak topics = topics with avg score < 60
    const topicMap = {};
    scores.forEach(s => {
      if (!topicMap[s.topic]) topicMap[s.topic] = [];
      topicMap[s.topic].push(parseFloat(s.score));
    });
    const topicAvgs = Object.entries(topicMap).map(([t, arr]) => ({
      topic: t, avg: Math.round(arr.reduce((a,b)=>a+b,0)/arr.length)
    }));
    const weakTopics   = topicAvgs.filter(t => t.avg < 60).map(t => t.topic);
    const strongTopics = topicAvgs.filter(t => t.avg >= 80).map(t => t.topic);

    return ok(res, {
      progress: progressR.rows[0] || {},
      avgScore, weakTopics, strongTopics,
      heatmap: heatmapR.rows,
      plan: planR.rows[0] || null,
    });
  } catch (err) { next(err); }
}

module.exports = { getDashboard, getProgress };
