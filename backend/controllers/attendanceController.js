const db = require('../config/db');
const { QueryTypes } = require('sequelize');

const VALID_STATUSES = new Set(['Present', 'Absent', 'Leave']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

exports.getAttendance = async (req, res) => {
  const dateFilter = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  if (dateFilter && !DATE_REGEX.test(dateFilter)) {
    return res.status(400).json({ error: 'Date must be in YYYY-MM-DD format' });
  }

  try {
    const query = dateFilter
      ? `SELECT a.id, a.student_id, a.date, a.status, s.name AS student_name, s.class AS class_name, s.roll_no
         FROM attendance a
         INNER JOIN students s ON s.id = a.student_id
         WHERE a.date = ?
         ORDER BY s.class, s.name, s.id`
      : `SELECT a.id, a.student_id, a.date, a.status, s.name AS student_name, s.class AS class_name, s.roll_no
         FROM attendance a
         INNER JOIN students s ON s.id = a.student_id
         ORDER BY a.date DESC, s.class, s.name`;

    const records = await db.query(query, {
      replacements: dateFilter ? [dateFilter] : [],
      type: QueryTypes.SELECT,
    });
    res.json(records);
  } catch (err) {
    console.error('Failed to fetch attendance:', err);
    res.status(500).json({ error: 'Failed to fetch attendance' });
  }
};

exports.getAttendanceSummary = async (req, res) => {
  try {
    const rows = await db.query(
      `SELECT
         s.id AS student_id,
         SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present,
         SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absent,
         SUM(CASE WHEN a.status = 'Leave' THEN 1 ELSE 0 END) AS leave_days,
         COUNT(a.id) AS total
       FROM students s
       LEFT JOIN attendance a ON a.student_id = s.id
       GROUP BY s.id`,
      { type: QueryTypes.SELECT }
    );

    const summary = rows.map((row) => {
      const present = Number(row.present) || 0;
      const absent = Number(row.absent) || 0;
      const leave = Number(row.leave_days) || 0;
      const total = Number(row.total) || 0;
      const percentage = total > 0 ? Number(((present / total) * 100).toFixed(1)) : null;
      return {
        student_id: row.student_id,
        present,
        absent,
        leave,
        total,
        percentage,
      };
    });

    res.json(summary);
  } catch (err) {
    console.error('Failed to fetch attendance summary:', err);
    res.status(500).json({ error: 'Failed to fetch attendance summary' });
  }
};

exports.bulkUpsertAttendance = async (req, res) => {
  const date = typeof req.body?.date === 'string' ? req.body.date.trim() : '';
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];

  if (!DATE_REGEX.test(date)) {
    return res.status(400).json({ error: 'A valid date (YYYY-MM-DD) is required' });
  }
  if (entries.length === 0) {
    return res.status(400).json({ error: 'Provide at least one attendance entry' });
  }

  for (const entry of entries) {
    const studentId = Number(entry?.student_id);
    if (!Number.isInteger(studentId) || studentId < 1 || !VALID_STATUSES.has(entry?.status)) {
      return res.status(400).json({ error: 'Each entry needs a valid student_id and status (Present, Absent, or Leave)' });
    }
  }

  try {
    let created = 0;
    let updated = 0;

    await db.transaction(async (transaction) => {
      for (const entry of entries) {
        const studentId = Number(entry.student_id);
        const status = entry.status;

        const [existing] = await db.query(
          'SELECT id FROM attendance WHERE student_id = ? AND date = ? LIMIT 1',
          {
            replacements: [studentId, date],
            type: QueryTypes.SELECT,
            transaction,
          }
        );

        if (existing) {
          await db.query(
            'UPDATE attendance SET status = ? WHERE id = ?',
            {
              replacements: [status, existing.id],
              type: QueryTypes.UPDATE,
              transaction,
            }
          );
          updated += 1;
        } else {
          await db.query(
            'INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?)',
            {
              replacements: [studentId, date, status],
              type: QueryTypes.INSERT,
              transaction,
            }
          );
          created += 1;
        }
      }
    });

    res.json({ date, saved: created + updated, created, updated });
  } catch (err) {
    console.error('Failed to save attendance:', err);
    res.status(500).json({ error: 'Failed to save attendance' });
  }
};
