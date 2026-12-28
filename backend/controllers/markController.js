const db = require('../config/db');
const { QueryTypes } = require('sequelize');

function parseMarkInput(body) {
  const studentId = Number(body?.student_id);
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const rawScore = body?.marks;
  const hasScore = rawScore !== '' && rawScore !== null && rawScore !== undefined;
  const score = hasScore ? Number(rawScore) : NaN;

  if (!Number.isInteger(studentId) || studentId < 1) {
    return { error: 'A valid student is required' };
  }
  if (!subject) {
    return { error: 'Subject is required' };
  }
  if (subject.length > 50) {
    return { error: 'Subject must be 50 characters or fewer' };
  }
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    return { error: 'Mark must be a whole number from 0 to 100' };
  }

  return { studentId, subject, score };
}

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
  const parsed = parseMarkInput(req.body);
  if (parsed.error) {
    return res.status(400).json({ error: parsed.error });
  }

  try {
    const [student] = await db.query('SELECT id FROM students WHERE id = ?', {
      replacements: [parsed.studentId],
      type: QueryTypes.SELECT,
    });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const [duplicate] = await db.query(
      'SELECT id FROM marks WHERE student_id = ? AND LOWER(subject) = LOWER(?) LIMIT 1',
      {
        replacements: [parsed.studentId, parsed.subject],
        type: QueryTypes.SELECT,
      }
    );
    if (duplicate) {
      return res.status(409).json({
        error: `This student already has a mark for ${parsed.subject}. Edit the existing record instead.`,
      });
    }

    const result = await db.query('INSERT INTO marks (student_id, subject, marks) VALUES (?, ?, ?)', {
      replacements: [parsed.studentId, parsed.subject, parsed.score],
      type: QueryTypes.INSERT,
    });
    res.status(201).json({
      id: result[0],
      student_id: parsed.studentId,
      subject: parsed.subject,
      marks: parsed.score,
    });
  } catch (err) {
    console.error('Failed to add mark:', err);
    res.status(500).json({ error: 'Failed to add mark' });
  }
};

exports.updateMark = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'A valid mark ID is required' });
  }

  const parsed = parseMarkInput(req.body);
  if (parsed.error) {
    return res.status(400).json({ error: parsed.error });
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
      replacements: [parsed.studentId],
      type: QueryTypes.SELECT,
    });
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const [duplicate] = await db.query(
      'SELECT id FROM marks WHERE student_id = ? AND LOWER(subject) = LOWER(?) AND id <> ? LIMIT 1',
      {
        replacements: [parsed.studentId, parsed.subject, id],
        type: QueryTypes.SELECT,
      }
    );
    if (duplicate) {
      return res.status(409).json({
        error: `This student already has a mark for ${parsed.subject}.`,
      });
    }

    await db.query('UPDATE marks SET student_id = ?, subject = ?, marks = ? WHERE id = ?', {
      replacements: [parsed.studentId, parsed.subject, parsed.score, id],
      type: QueryTypes.UPDATE,
    });
    res.json({
      id,
      student_id: parsed.studentId,
      subject: parsed.subject,
      marks: parsed.score,
    });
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
