'use strict';
const { query } = require('../config/database');
const { fail } = require('../utils/response');

function safeArr(v) {
  if (Array.isArray(v)) return v;
  try { return JSON.parse(v||'[]'); } catch { return []; }
}

function noteToText(note, dayNum) {
  const concepts = safeArr(note.content);
  let t = `${'='.repeat(60)}\nDay ${dayNum}: ${note.title}\n${'='.repeat(60)}\n\n`;
  if (note.summary) t += `SUMMARY\n${'-'.repeat(40)}\n${note.summary}\n\n`;
  concepts.forEach((c, i) => {
    t += `${i+1}. ${c.name}\n${'-'.repeat(40)}\n`;
    t += `${c.explanation}\n\n`;
    if (c.example)     t += `  Example: ${c.example}\n\n`;
    if (c.keyTakeaway) t += `  Key Takeaway: ${c.keyTakeaway}\n\n`;
  });
  return t;
}

// GET /api/download/day/:dayId
async function downloadDayNotes(req, res, next) {
  try {
    const r = await query(
      'SELECT n.*, pd.day_number FROM notes n JOIN plan_days pd ON n.plan_day_id=pd.id WHERE n.plan_day_id=$1 AND n.user_id=$2',
      [req.params.dayId, req.user.id]);
    if (!r.rows.length) return fail(res, 'Notes not found', 404);
    const note = r.rows[0];
    const text = noteToText(note, note.day_number);
    const filename = `Day_${note.day_number}_${note.topic.replace(/[^a-z0-9]/gi,'_').slice(0,40)}_notes.txt`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(text);
  } catch (err) { next(err); }
}

// GET /api/download/plan/:planId
async function downloadPlanNotes(req, res, next) {
  try {
    const planR = await query('SELECT * FROM learning_plans WHERE id=$1 AND user_id=$2', [req.params.planId, req.user.id]);
    if (!planR.rows.length) return fail(res, 'Plan not found', 404);
    const plan = planR.rows[0];

    const notesR = await query(
      `SELECT n.*, pd.day_number FROM notes n JOIN plan_days pd ON n.plan_day_id=pd.id
       WHERE pd.plan_id=$1 AND n.user_id=$2 ORDER BY pd.day_number`,
      [plan.id, req.user.id]);

    if (!notesR.rows.length) return fail(res, 'No notes found for this plan', 404);

    let full = `SMRITIYANTRA STUDY NOTES\n${'='.repeat(60)}\n`;
    full += `Goal: ${plan.goal}\nSubject: ${plan.subject}\nLevel: ${plan.level}\n`;
    full += `Duration: ${plan.start_date} to ${plan.end_date}\n${'='.repeat(60)}\n\n`;

    notesR.rows.forEach(note => {
      full += noteToText(note, note.day_number);
    });

    const filename = `${plan.subject.replace(/[^a-z0-9]/gi,'_').slice(0,30)}_Complete_Notes.txt`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(full);
  } catch (err) { next(err); }
}

module.exports = { downloadDayNotes, downloadPlanNotes };
