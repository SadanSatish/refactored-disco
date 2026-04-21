'use strict';
const { query, withTransaction } = require('../config/database');
const practiceService = require('../services/practiceService');
const { ok, fail } = require('../utils/response');
const logger = require('../utils/logger');

async function generate(req, res, next) {
  try {
    const { dayId } = req.params;
    const dr = await query(
      'SELECT pd.*, lp.subject, lp.level FROM plan_days pd JOIN learning_plans lp ON pd.plan_id=lp.id WHERE pd.id=$1 AND pd.user_id=$2',
      [dayId, req.user.id]);
    if (!dr.rows.length) return fail(res, 'Day not found', 404);
    const day = dr.rows[0];

    const existing = await query('SELECT * FROM practice_questions WHERE plan_day_id=$1 ORDER BY difficulty', [dayId]);
    if (existing.rows.length) return ok(res, { questions: existing.rows });

    // Use new service with provider manager
    const questions = await practiceService.generatePractice({
      subject: day.subject,
      topic: day.topic,
      level: day.level || 'Beginner'
    });

    const inserted = await withTransaction(async (client) => {
      if (!questions.length) return [];
      
      // BATCH INSERT: Single query for all questions
      const values = [];
      const params = [dayId, req.user.id];
      let paramIdx = 2;
      
      for (const q of questions) {
        values.push(`($1,$2,$${paramIdx+1},$${paramIdx+2},$${paramIdx+3},$${paramIdx+4},$${paramIdx+5},$${paramIdx+6},$${paramIdx+7},$${paramIdx+8})`);
        params.push(
          q.question,
          q.difficulty||'medium',
          JSON.stringify(q.hints||[]),
          q.solution||'',
          JSON.stringify(q.solution_steps||[]),
          q.topic_tag||day.topic,
          null,
          null
        );
        paramIdx += 8;
      }
      
      const res = await client.query(
        `INSERT INTO practice_questions (plan_day_id,user_id,question,difficulty,hints,solution,solution_steps,topic_tag,session_id,created_at)
         VALUES ${values.join(',')} RETURNING *`,
        params
      );
      return res.rows;
    });

    return ok(res, { questions: inserted }, 'Practice problems generated', 201);
  } catch (err) { next(err); }
}

async function recordAttempt(req, res, next) {
  try {
    const { questionId } = req.params;
    const { user_answer, hints_used } = req.body;
    const r = await query(
      `INSERT INTO practice_attempts (question_id,user_id,user_answer,hints_used)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [questionId, req.user.id, user_answer||'', hints_used||0]
    );
    return ok(res, { attempt: r.rows[0] });
  } catch (err) { next(err); }
}

async function revealSolution(req, res, next) {
  try {
    const { questionId } = req.params;
    const r = await query(
      'SELECT solution, solution_steps FROM practice_questions WHERE id=$1 AND user_id=$2',
      [questionId, req.user.id]);
    if (!r.rows.length) return fail(res, 'Question not found', 404);
    return ok(res, { solution: r.rows[0].solution, steps: r.rows[0].solution_steps });
  } catch (err) { next(err); }
}

module.exports = { generate, recordAttempt, revealSolution };
