const db = require('../config/db');
const { QueryTypes } = require('sequelize');

exports.getMarks = async (req, res) => {
  try {
    const marks = await db.query(
      `SELECT marks.id, marks.student_id, students.name AS student_name,
        students.class AS class_name, marks.subject, marks.marks
       FROM marks
       INNER JOIN students ON students.id = marks.student_id
       ORDER BY students.name, marks.subject, marks.id`,
      { type: QueryTypes.SELECT }
    );
    res.json(marks);
  } catch (err) {
    console.error('Failed to fetch marks:', err);
    res.status(500).json({ error: 'Failed to fetch marks' });
  }
};

exports.addMark = async (req, res) => {
  const studentId = Number(req.body.student_id);
  const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : '';
  const score = Number(req.body.marks);
  if (!Number.isInteger(studentId) || studentId < 1 || !subject || !Number.isInteger(score) || score < 0 || score > 100) {
    return res.status(400).json({ error: 'A valid student, subject, and mark from 0 to 100 are required' });
  }

  try {
    const [student] = await db.query('SELECT id FROM students WHERE id = ?', {
      replacements: [studentId],
      type: QueryTypes.SELECT,
    });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const result = await db.query('INSERT INTO marks (student_id, subject, marks) VALUES (?, ?, ?)', {
      replacements: [studentId, subject, score],
      type: QueryTypes.INSERT,
    });
    res.status(201).json({ id: result[0], student_id: studentId, subject, marks: score });
  } catch (err) {
    console.error('Failed to add mark:', err);
    res.status(500).json({ error: 'Failed to add mark' });
  }
};

exports.updateMark = async (req, res) => {
  const id = Number(req.params.id);
  const studentId = Number(req.body.student_id);
  const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : '';
  const score = Number(req.body.marks);
  if (!Number.isInteger(id) || id < 1 || !Number.isInteger(studentId) || studentId < 1 ||
    !subject || !Number.isInteger(score) || score < 0 || score > 100) {
    return res.status(400).json({ error: 'A valid mark ID, student, subject, and mark from 0 to 100 are required' });
  }

  try {
    const [existingMark] = await db.query('SELECT id FROM marks WHERE id = ?', {
      replacements: [id],
      type: QueryTypes.SELECT,
    });
    if (!existingMark) {
      return res.status(404).json({ error: 'Mark not found' });
    }

    const [student] = await db.query('SELECT id FROM students WHERE id = ?', {
      replacements: [studentId],
      type: QueryTypes.SELECT,
    });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    await db.query('UPDATE marks SET student_id = ?, subject = ?, marks = ? WHERE id = ?', {
      replacements: [studentId, subject, score, id],
      type: QueryTypes.UPDATE,
    });
    res.json({ id, student_id: studentId, subject, marks: score });
  } catch (err) {
    console.error('Failed to update mark:', err);
    res.status(500).json({ error: 'Failed to update mark' });
  }
};

exports.deleteMark = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'A valid mark ID is required' });
  }

  try {
    const [existingMark] = await db.query('SELECT id FROM marks WHERE id = ?', {
      replacements: [id],
      type: QueryTypes.SELECT,
    });
    if (!existingMark) {
      return res.status(404).json({ error: 'Mark not found' });
    }

    await db.query('DELETE FROM marks WHERE id = ?', {
      replacements: [id],
      type: QueryTypes.DELETE,
    });
    res.status(204).end();
  } catch (err) {
    console.error('Failed to delete mark:', err);
    res.status(500).json({ error: 'Failed to delete mark' });
  }
};