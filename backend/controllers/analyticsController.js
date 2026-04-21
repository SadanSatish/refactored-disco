'use strict';
const { query } = require('../config/database');
const { ok } = require('../utils/response');

async function getAnalytics(req, res, next) {
  try {
    const uid = req.user.id;

    const [planR, progressR, quizSubR, practiceR, heatmapR, userR] = await Promise.all([
      query("SELECT * FROM learning_plans WHERE user_id=$1 AND status='active' LIMIT 1", [uid]),
      query('SELECT * FROM progress WHERE user_id=$1', [uid]),
      query(
        `SELECT qs.score, qs.correct_count, qs.total_count, qs.submitted_at, pd.topic
         FROM quiz_submissions qs JOIN plan_days pd ON qs.plan_day_id=pd.id
         WHERE qs.user_id=$1 ORDER BY qs.submitted_at DESC`,
        [uid]
      ),
      query('SELECT COUNT(*) AS total FROM practice_attempts WHERE user_id=$1', [uid]),
      query(
        `SELECT DATE(completed_at) AS day, COUNT(*) AS count
         FROM plan_days WHERE user_id=$1 AND is_completed=true
         AND completed_at > NOW() - INTERVAL '90 days'
         GROUP BY DATE(completed_at) ORDER BY day`,
        [uid]
      ),
      query('SELECT study_streak, last_active FROM users WHERE id=$1', [uid]),
    ]);

    const plan     = planR.rows[0] || null;
    const progress = progressR.rows[0] || {};
    const subs     = quizSubR.rows;
    const userData = userR.rows[0] || {};

    // Overall quiz stats
    const avgScore = subs.length
      ? Math.round(subs.reduce((a, b) => a + parseFloat(b.score), 0) / subs.length)
      : 0;

    // Per-topic breakdown
    const topicMap = {};
    subs.forEach(s => {
      if (!topicMap[s.topic]) topicMap[s.topic] = { scores: [], count: 0 };
      topicMap[s.topic].scores.push(parseFloat(s.score));
      topicMap[s.topic].count++;
    });
    const topicPerformance = Object.entries(topicMap).map(([topic, d]) => ({
      topic,
      avg: Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length),
      count: d.count,
    }));

    const weakAreas   = topicPerformance.filter(t => t.avg < 60).map(t => t.topic);
    const strongAreas = topicPerformance.filter(t => t.avg >= 80).map(t => t.topic);

    // Recent quiz trend (last 30 days)
    const dailyTrend = subs
      .filter(s => new Date(s.submitted_at) > new Date(Date.now() - 30 * 86400000))
      .reduce((acc, s) => {
        const day = new Date(s.submitted_at).toISOString().split('T')[0];
        if (!acc[day]) acc[day] = { scores: [] };
        acc[day].scores.push(parseFloat(s.score));
        return acc;
      }, {});
    const quizTrend = Object.entries(dailyTrend)
      .map(([date, d]) => ({ date, avg: Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length) }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Recommendations
    const recommendations = [];
    if (weakAreas.length) recommendations.push(`Focus more on: ${weakAreas.slice(0,3).join(', ')}`);
    if (strongAreas.length) recommendations.push(`Strong areas: ${strongAreas.slice(0,3).join(', ')}`);
    const streak = userData.study_streak || 0;
    if (streak >= 3) recommendations.push(`${streak}-day streak! Keep it going 🔥`);
    if ((progress.completed_days || 0) === 0) recommendations.push('Complete your first study day to see detailed insights');

    return ok(res, {
      summary: {
        completedDays: progress.completed_days || 0,
        totalDays:     progress.total_days || plan?.total_days || 0,
        avgScore,
        streak,
        practiceAttempts: +practiceR.rows[0].total,
        weakAreas,
        strongAreas,
      },
      topicPerformance,
      quizTrend,
      heatmap: heatmapR.rows,
      recommendations,
      plan,
    });
  } catch (err) { next(err); }
}

module.exports = { getAnalytics };
