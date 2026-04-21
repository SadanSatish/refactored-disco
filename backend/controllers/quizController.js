'use strict';
const { query, withTransaction } = require('../config/database');
const quizService = require('../services/quizService');
const { ok, fail } = require('../utils/response');

async function generate(req, res, next) {
  try {
    const { dayId } = req.params;
    const dr = await query(
      'SELECT pd.*, lp.subject, lp.language, lp.level FROM plan_days pd JOIN learning_plans lp ON pd.plan_id=lp.id WHERE pd.id=$1 AND pd.user_id=$2',
      [dayId, req.user.id]);
    if (!dr.rows.length) return fail(res, 'Day not found', 404);
    const day = dr.rows[0];

    // Idempotent
    const existing = await query('SELECT * FROM quiz_questions WHERE plan_day_id=$1 ORDER BY id', [dayId]);
    if (existing.rows.length) return ok(res, { questions: existing.rows.map(stripCorrect) });

    const noteR = await query('SELECT content FROM notes WHERE plan_day_id=$1', [dayId]);
    const concepts = noteR.rows[0]?.content || [];

    const questions = await quizService.generateQuiz({
      subject: day.subject, topic: day.topic,
      notesContent: concepts, level: day.level||'Beginner', count: 7,
    });

    const inserted = await withTransaction(async (client) => {
      if (!questions.length) return [];
      
      // BATCH INSERT: Single query for all questions
      const values = [];
      const params = [dayId, req.user.id];
      let paramIdx = 2;
      
      for (const q of questions) {
        values.push(`($1,$2,$${paramIdx+1},$${paramIdx+2},$${paramIdx+3},$${paramIdx+4},$${paramIdx+5},$${paramIdx+6},$${paramIdx+7},$${paramIdx+8},$${paramIdx+9})`);
        params.push(
          q.question, 
          q.question_type||'mcq',
          JSON.stringify(q.options||[]), 
          q.correct_index, 
          q.correct_answer||null,
          q.explanation||'', 
          q.difficulty||'medium',
          null,
          null
        );
        paramIdx += 9;
      }
      
      const res = await client.query(
        `INSERT INTO quiz_questions (plan_day_id,user_id,question,question_type,options,correct_index,correct_answer,explanation,difficulty,session_id,created_at)
         VALUES ${values.join(',')} RETURNING *`,
        params
      );
      return res.rows;
    });

    return ok(res, { questions: inserted.map(stripCorrect) }, 'Quiz generated', 201);
  } catch (err) { next(err); }
}

async function submit(req, res, next) {
  try {
    const { dayId } = req.params;
    const { answers } = req.body;
    if (!Array.isArray(answers)) return fail(res, 'answers must be array');

    const questR = await query('SELECT * FROM quiz_questions WHERE plan_day_id=$1 ORDER BY id', [dayId]);
    if (!questR.rows.length) return fail(res, 'Quiz not generated yet', 403);

    const { evaluated, score, correct, total } = quizService.evaluateAnswers(questR.rows, answers);

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO quiz_submissions (plan_day_id,user_id,answers,score,correct_count,total_count) VALUES ($1,$2,$3,$4,$5,$6)`,
        [dayId, req.user.id, JSON.stringify(answers), score, correct, total]
      );
      await client.query(
        "UPDATE plan_days SET quiz_done=true, current_step=CASE WHEN current_step='quiz' THEN 'practice' ELSE current_step END WHERE id=$1",
        [dayId]
      );
      // Update quiz average in progress
      await client.query(
        `UPDATE progress SET quiz_avg=(
          SELECT AVG(score) FROM quiz_submissions WHERE user_id=$1
        ), updated_at=NOW() WHERE user_id=$1`,
        [req.user.id]
      );
    });

    return ok(res, { evaluated, score, correct, total });
  } catch (err) { next(err); }
}

async function getResult(req, res, next) {
  try {
    const subR = await query(
      'SELECT * FROM quiz_submissions WHERE plan_day_id=$1 AND user_id=$2 ORDER BY submitted_at DESC LIMIT 1',
      [req.params.dayId, req.user.id]);
    if (!subR.rows.length) return fail(res, 'No submission', 404);
    const questR = await query('SELECT * FROM quiz_questions WHERE plan_day_id=$1 ORDER BY id', [req.params.dayId]);
    const { evaluated } = quizService.evaluateAnswers(questR.rows, subR.rows[0].answers);
    return ok(res, { result: subR.rows[0], evaluated });
  } catch (err) { next(err); }
}

function stripCorrect(q) {
  const { correct_index, correct_answer, ...safe } = q; return safe;
}
module.exports = { generate, submit, getResult };
