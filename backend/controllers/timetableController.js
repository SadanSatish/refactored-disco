'use strict';
const { query, withTransaction } = require('../config/database');
const { ok, fail } = require('../utils/response');

async function getAll(req, res, next) {
  try {
    const r = await query(
      'SELECT * FROM timetable_entries WHERE user_id=$1 ORDER BY day_order ASC',
      [req.user.id]
    );
    return ok(res, { timetable: r.rows });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { days } = req.body;
    if (!Array.isArray(days) || days.length === 0)
      return fail(res, 'days must be a non-empty array');
    if (days.length > 365)
      return fail(res, 'Maximum 365 days per timetable');

    for (const d of days) {
      if (!d.day_label?.trim()) return fail(res, 'Each day requires a day_label');
      if (!d.subject?.trim())   return fail(res, 'Each day requires a subject');
      if (!d.topic?.trim())     return fail(res, 'Each day requires a topic');
      if (d.topic.length > 500) return fail(res, 'Topic too long (max 500 chars)');
    }

    const inserted = await withTransaction(async (client) => {
      await client.query('DELETE FROM timetable_entries WHERE user_id=$1', [req.user.id]);
      
      // BATCH INSERT: Single query for all entries
      const values = [];
      const params = [req.user.id];
      let paramIdx = 1;
      const rows = [];
      
      for (let i = 0; i < days.length; i++) {
        const d = days[i];
        values.push(`($1,$${paramIdx+1},$${paramIdx+2},$${paramIdx+3},$${paramIdx+4},'pending',$${paramIdx+5})`);
        params.push(d.day_label.trim(), d.subject.trim(), d.topic.trim(), i + 1, d.estimated_minutes || 60, 'timetable');
        paramIdx += 5;
      }
      
      const res = await client.query(
        `INSERT INTO timetable_entries
           (user_id, day_label, subject, topic, day_order, status, estimated_minutes, source)
         VALUES ${values.join(',')} RETURNING *`,
        params
      );
      return res.rows;
    });

    return ok(res, { timetable: inserted }, 'Timetable saved', 201);
  } catch (err) { next(err); }
}

async function updateEntry(req, res, next) {
  try {
    const { id } = req.params;
    const { day_label, subject, topic } = req.body;
    const r = await query(
      `UPDATE timetable_entries
       SET day_label=COALESCE($1,day_label), subject=COALESCE($2,subject),
           topic=COALESCE($3,topic), updated_at=NOW()
       WHERE id=$4 AND user_id=$5 RETURNING *`,
      [day_label?.trim() || null, subject?.trim() || null, topic?.trim() || null, id, req.user.id]
    );
    if (!r.rows.length) return fail(res, 'Entry not found', 404);
    return ok(res, { entry: r.rows[0] });
  } catch (err) { next(err); }
}

async function deleteEntry(req, res, next) {
  try {
    const r = await query(
      'DELETE FROM timetable_entries WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!r.rows.length) return fail(res, 'Entry not found', 404);
    return ok(res, {}, 'Entry deleted');
  } catch (err) { next(err); }
}

module.exports = { getAll, create, updateEntry, deleteEntry };
