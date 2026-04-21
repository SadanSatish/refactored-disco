'use strict';
const { query, withTransaction } = require('../config/database');
const plannerService = require('../services/plannerService');
const youtubeService = require('../services/youtubeService');
const notesService   = require('../services/notesService');
const quizService    = require('../services/quizService');
const { ok, fail }   = require('../utils/response');
const logger         = require('../utils/logger');

// POST /api/planner/generate
async function generate(req, res, next) {
  try {
    const { goal, subject, start_date, end_date, hours_per_day, level, language } = req.body;
    if (!goal?.trim() || !subject?.trim() || !start_date || !end_date)
      return fail(res, 'goal, subject, start_date, end_date are required');
    if (hours_per_day < 0.5 || hours_per_day > 12)
      return fail(res, 'hours_per_day must be between 0.5 and 12');

    const start = new Date(start_date);
    const end   = new Date(end_date);
    if (isNaN(start) || isNaN(end)) return fail(res, 'Invalid dates');
    if (end <= start) return fail(res, 'end_date must be after start_date');

    const totalDays = Math.ceil((end - start) / 86400000) + 1;
    if (totalDays > 365) return fail(res, 'Plan cannot exceed 365 days');
    if (totalDays < 1)   return fail(res, 'Plan must be at least 1 day');

    const uid = req.user.id;

    // Deactivate old plans
    await query("UPDATE learning_plans SET status='archived' WHERE user_id=$1 AND status='active'", [uid]);

    // Generate AI plan
    const planData = await plannerService.generatePlan({
      goal: goal.trim(), subject: subject.trim(), totalDays,
      hoursPerDay: parseFloat(hours_per_day), level: level || 'Beginner',
      language: language || 'English',
    });

    const days = planData.days.slice(0, totalDays);

    // Save plan + days in transaction
    const plan = await withTransaction(async (client) => {
      const pr = await client.query(
        `INSERT INTO learning_plans (user_id,goal,subject,start_date,end_date,hours_per_day,level,language,status,total_days)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'active',$9) RETURNING *`,
        [uid, goal.trim(), subject.trim(), start_date, end_date,
         parseFloat(hours_per_day), level||'Beginner', language||'English', totalDays]
      );
      const plan = pr.rows[0];

      // BATCH INSERT: Single query for all days (instead of loop)
      if (days.length > 0) {
        const values = [];
        const params = [plan.id, uid];
        let paramIdx = 2;
        for (let i = 0; i < days.length; i++) {
          const d = days[i];
          const dayDate = new Date(start);
          dayDate.setDate(dayDate.getDate() + i);
          const dateStr = dayDate.toISOString().split('T')[0];
          values.push(`($1,$2,$${paramIdx+1},$${paramIdx+2},$${paramIdx+3},$${paramIdx+4},$${paramIdx+5},$${paramIdx+6},$${paramIdx+7})`);
          params.push(i+1, dateStr, d.topic, JSON.stringify(d.subtopics||[]), d.estimated_minutes||60, null, false);
          paramIdx += 7;
        }
        await client.query(
          `INSERT INTO plan_days (plan_id,user_id,day_number,date,topic,subtopics,estimated_minutes,video_url,is_completed)
           VALUES ${values.join(',')}`,
          params
        );
      }

      // Init progress row
      await client.query(
        `INSERT INTO progress (user_id, total_days) VALUES ($1,$2)
         ON CONFLICT (user_id) DO UPDATE SET total_days=$2, updated_at=NOW()`,
        [uid, totalDays]
      );
      return plan;
    });

    // Kick off background video fetch for ALL days (don't block response)
    _prefetchAllVideos(uid, plan.id, days, subject).catch(() => {});

    const daysR = await query('SELECT * FROM plan_days WHERE plan_id=$1 ORDER BY day_number', [plan.id]);
    return ok(res, { plan: { ...plan, days: daysR.rows } }, 'Plan generated!', 201);
  } catch (err) { next(err); }
}

// GET /api/planner/active
async function getActive(req, res, next) {
  try {
    const pr = await query(
      "SELECT * FROM learning_plans WHERE user_id=$1 AND status='active' ORDER BY created_at DESC LIMIT 1",
      [req.user.id]
    );
    if (!pr.rows.length) return ok(res, { plan: null });
    const plan = pr.rows[0];
    const dr = await query('SELECT * FROM plan_days WHERE plan_id=$1 ORDER BY day_number', [plan.id]);
    return ok(res, { plan: { ...plan, days: dr.rows } });
  } catch (err) { next(err); }
}

// GET /api/planner/all
async function getAll(req, res, next) {
  try {
    const r = await query('SELECT * FROM learning_plans WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id]);
    return ok(res, { plans: r.rows });
  } catch (err) { next(err); }
}

// GET /api/planner/day/:dayId
async function getDay(req, res, next) {
  try {
    const dr = await query('SELECT * FROM plan_days WHERE id=$1 AND user_id=$2', [req.params.dayId, req.user.id]);
    if (!dr.rows.length) return fail(res, 'Day not found', 404);
    const day = dr.rows[0];

    // Lazy-load video if missing
    if (!day.video_url) {
      const planR = await query('SELECT subject FROM learning_plans WHERE id=$1', [day.plan_id]);
      const subject = planR.rows[0]?.subject || '';
      const videos = await youtubeService.search(subject, day.topic);
      if (videos[0] && !videos[0].isSearchFallback) {
        await query(
          'UPDATE plan_days SET video_url=$1, video_id=$2, video_title=$3 WHERE id=$4',
          [videos[0].url, videos[0].videoId, videos[0].title, day.id]
        );
        day.video_url   = videos[0].url;
        day.video_id    = videos[0].videoId;
        day.video_title = videos[0].title;
      }
    }

    // Load associated content
    const [notesR, quizR, practiceR] = await Promise.all([
      query('SELECT * FROM notes WHERE plan_day_id=$1', [day.id]),
      query('SELECT * FROM quiz_questions WHERE plan_day_id=$1 ORDER BY id', [day.id]),
      query('SELECT * FROM practice_questions WHERE plan_day_id=$1 ORDER BY difficulty', [day.id]),
    ]);

    return ok(res, {
      day,
      note:      notesR.rows[0] || null,
      questions: quizR.rows.map(stripCorrect),
      practice:  practiceR.rows,
    });
  } catch (err) { next(err); }
}

// POST /api/planner/day/:dayId/complete-step
async function completeStep(req, res, next) {
  try {
    const { step } = req.body; // 'video'|'notes'|'quiz'|'practice'
    const validSteps = ['video', 'notes', 'quiz', 'practice'];
    if (!validSteps.includes(step)) return fail(res, 'Invalid step');

    const dr = await query('SELECT * FROM plan_days WHERE id=$1 AND user_id=$2', [req.params.dayId, req.user.id]);
    if (!dr.rows.length) return fail(res, 'Day not found', 404);
    const day = dr.rows[0];

    const col = `${step}_done`;
    const stepOrder = validSteps;
    const stepIdx = stepOrder.indexOf(step);
    const nextStep = stepOrder[stepIdx + 1] || 'complete';

    await query(`UPDATE plan_days SET ${col}=true, current_step=$1 WHERE id=$2`, [nextStep, day.id]);

    // If all steps done, mark day complete
    const updatedDay = { ...day, [col]: true, current_step: nextStep };
    if (updatedDay.video_done && updatedDay.notes_done && updatedDay.quiz_done) {
      await withTransaction(async (client) => {
        await client.query(
          'UPDATE plan_days SET is_completed=true, completed_at=NOW() WHERE id=$1',
          [day.id]
        );
        await client.query(
          `UPDATE learning_plans SET completed_days=completed_days+1, updated_at=NOW() WHERE id=$1`,
          [day.plan_id]
        );
        await client.query(
          `INSERT INTO progress (user_id, completed_days, total_days, updated_at)
           VALUES ($1, 1, (SELECT total_days FROM learning_plans WHERE id=$2), NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             completed_days=progress.completed_days+1,
             last_study_date=CURRENT_DATE,
             updated_at=NOW()`,
          [req.user.id, day.plan_id]
        );
      });
    }

    return ok(res, { step, nextStep, dayComplete: updatedDay.video_done && updatedDay.notes_done && updatedDay.quiz_done });
  } catch (err) { next(err); }
}

// POST /api/planner/:planId/regenerate
async function regenerate(req, res, next) {
  try {
    const planR = await query('SELECT * FROM learning_plans WHERE id=$1 AND user_id=$2', [req.params.planId, req.user.id]);
    if (!planR.rows.length) return fail(res, 'Plan not found', 404);
    const plan = planR.rows[0];

    const totalDays = Math.ceil((new Date(plan.end_date) - new Date(plan.start_date)) / 86400000) + 1;
    const planData  = await plannerService.generatePlan({
      goal: plan.goal, subject: plan.subject, totalDays,
      hoursPerDay: parseFloat(plan.hours_per_day), level: plan.level, language: plan.language,
    });

    await withTransaction(async (client) => {
      await client.query('DELETE FROM plan_days WHERE plan_id=$1', [plan.id]);
      // BATCH INSERT: Single query for all days
      if (planData.days.length > 0) {
        const values = [];
        const params = [plan.id, req.user.id];
        let paramIdx = 2;
        for (let i = 0; i < planData.days.length; i++) {
          const d = planData.days[i];
          const dayDate = new Date(plan.start_date);
          dayDate.setDate(dayDate.getDate() + i);
          const dateStr = dayDate.toISOString().split('T')[0];
          values.push(`($1,$2,$${paramIdx+1},$${paramIdx+2},$${paramIdx+3},$${paramIdx+4},$${paramIdx+5},$${paramIdx+6},$${paramIdx+7})`);
          params.push(i+1, dateStr, d.topic, JSON.stringify(d.subtopics||[]), d.estimated_minutes||60, null, false);
          paramIdx += 7;
        }
        await client.query(
          `INSERT INTO plan_days (plan_id,user_id,day_number,date,topic,subtopics,estimated_minutes,video_url,is_completed)
           VALUES ${values.join(',')}`,
          params
        );
      }
      await client.query(
        "UPDATE learning_plans SET completed_days=0, updated_at=NOW() WHERE id=$1", [plan.id]
      );
    });

    const daysR = await query('SELECT * FROM plan_days WHERE plan_id=$1 ORDER BY day_number', [plan.id]);
    return ok(res, { plan: { ...plan, days: daysR.rows } }, 'Plan regenerated!');
  } catch (err) { next(err); }
}

// DELETE /api/planner/:planId
async function archivePlan(req, res, next) {
  try {
    const r = await query(
      "UPDATE learning_plans SET status='archived' WHERE id=$1 AND user_id=$2 RETURNING id",
      [req.params.planId, req.user.id]
    );
    if (!r.rows.length) return fail(res, 'Plan not found', 404);
    return ok(res, {}, 'Plan archived');
  } catch (err) { next(err); }
}

async function _prefetchAllVideos(userId, planId, days, subject) {
  try {
    const dayRecords = await query('SELECT id, day_number, topic FROM plan_days WHERE plan_id=$1 ORDER BY day_number', [planId]);
    if (!dayRecords.rows.length) return;
    
    const updates = [];
    for (const dayRecord of dayRecords.rows) {
      try {
        const videos = await youtubeService.search(subject, dayRecord.topic);
        if (videos[0] && !videos[0].isSearchFallback) {
          updates.push({
            dayId: dayRecord.id,
            url: videos[0].url,
            videoId: videos[0].videoId,
            title: videos[0].title,
          });
        }
      } catch (err) {
        logger.warn(`[Planner] Video fetch failed for day ${dayRecord.day_number}: ${err.message}`);
      }
    }
    
    // Batch update all videos
    for (const update of updates) {
      await query(
        'UPDATE plan_days SET video_url=$1, video_id=$2, video_title=$3 WHERE id=$4',
        [update.url, update.videoId, update.title, update.dayId]
      );
    }
  } catch (err) {
    logger.error(`[Planner] Video prefetch failed: ${err.message}`);
  }
}

function stripCorrect(q) {
  const { correct_index, correct_answer, ...safe } = q;
  return safe;
}

module.exports = { generate, getActive, getAll, getDay, completeStep, regenerate, archivePlan };
