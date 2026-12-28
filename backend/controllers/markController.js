const db = require('../config/db');
const { QueryTypes } = require('sequelize');

function parseMarkInput(body) {
  const studentId = Number(body?.student_id);
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const rawTerm = body?.exam_term ?? body?.examTerm ?? 'Annual';
  const examTerm = typeof rawTerm === 'string' ? rawTerm.trim() : 'Annual';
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
  if (!examTerm) {
    return { error: 'Exam term is required' };
  }
  if (examTerm.length > 30) {
    return { error: 'Exam term must be 30 characters or fewer' };
  }
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    return { error: 'Mark must be a whole number from 0 to 100' };
  }

  return { studentId, subject, examTerm, score };
}

exports.getMarks = async (req, res) => {
  const termFilter = typeof req.query.term === 'string' ? req.query.term.trim() : '';
  try {
    const query = termFilter
      ? `SELECT marks.id, marks.student_id, students.roll_no, students.name AS student_name,
           students.class AS class_name, marks.subject, marks.exam_term, marks.marks
         FROM marks
         INNER JOIN students ON students.id = marks.student_id
         WHERE LOWER(marks.exam_term) = LOWER(?)
         ORDER BY students.name, marks.subject, marks.id`
      : `SELECT marks.id, marks.student_id, students.roll_no, students.name AS student_name,
           students.class AS class_name, marks.subject, marks.exam_term, marks.marks
         FROM marks
         INNER JOIN students ON students.id = marks.student_id
         ORDER BY students.name, marks.exam_term, marks.subject, marks.id`;

    const marks = await db.query(query, {
      replacements: termFilter ? [termFilter] : [],
      type: QueryTypes.SELECT,
    });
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
      'SELECT id FROM marks WHERE student_id = ? AND LOWER(subject) = LOWER(?) AND LOWER(exam_term) = LOWER(?) LIMIT 1',
      {
        replacements: [parsed.studentId, parsed.subject, parsed.examTerm],
        type: QueryTypes.SELECT,
      }
    );
    if (duplicate) {
      return res.status(409).json({
        error: `This student already has a ${parsed.examTerm} mark for ${parsed.subject}. Edit the existing record instead.`,
      });
    }

    const result = await db.query(
      'INSERT INTO marks (student_id, subject, exam_term, marks) VALUES (?, ?, ?, ?)',
      {
        replacements: [parsed.studentId, parsed.subject, parsed.examTerm, parsed.score],
        type: QueryTypes.INSERT,
      }
    );
    res.status(201).json({
      id: result[0],
      student_id: parsed.studentId,
      subject: parsed.subject,
      exam_term: parsed.examTerm,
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
      'SELECT id FROM marks WHERE student_id = ? AND LOWER(subject) = LOWER(?) AND LOWER(exam_term) = LOWER(?) AND id <> ? LIMIT 1',
      {
        replacements: [parsed.studentId, parsed.subject, parsed.examTerm, id],
        type: QueryTypes.SELECT,
      }
    );
    if (duplicate) {
      return res.status(409).json({
        error: `This student already has a ${parsed.examTerm} mark for ${parsed.subject}.`,
      });
    }

    await db.query(
      'UPDATE marks SET student_id = ?, subject = ?, exam_term = ?, marks = ? WHERE id = ?',
      {
        replacements: [parsed.studentId, parsed.subject, parsed.examTerm, parsed.score, id],
        type: QueryTypes.UPDATE,
      }
    );
    res.json({
      id,
      student_id: parsed.studentId,
      subject: parsed.subject,
      exam_term: parsed.examTerm,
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

exports.bulkUpsertMarks = async (req, res) => {
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const rawTerm = req.body?.exam_term ?? req.body?.examTerm ?? 'Annual';
  const examTerm = typeof rawTerm === 'string' ? rawTerm.trim() : 'Annual';
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];

  if (!subject || subject.length > 50) {
    return res.status(400).json({ error: 'A valid subject (1–50 characters) is required' });
  }
  if (!examTerm || examTerm.length > 30) {
    return res.status(400).json({ error: 'A valid exam term (1–30 characters) is required' });
  }
  if (entries.length === 0) {
    return res.status(400).json({ error: 'Provide at least one student mark to save' });
  }

  const normalized = [];
  for (const entry of entries) {
    const studentId = Number(entry?.student_id);
    const rawScore = entry?.marks;
    if (rawScore === '' || rawScore === null || rawScore === undefined) {
      continue;
    }
    const score = Number(rawScore);
    if (!Number.isInteger(studentId) || studentId < 1 || !Number.isInteger(score) || score < 0 || score > 100) {
      return res.status(400).json({ error: 'Every entered mark must be a whole number from 0 to 100' });
    }
    normalized.push({ studentId, score });
  }

  if (normalized.length === 0) {
    return res.status(400).json({ error: 'Enter at least one mark before saving' });
  }

  try {
    let created = 0;
    let updated = 0;

    await db.transaction(async (transaction) => {
      for (const { studentId, score } of normalized) {
        const [student] = await db.query('SELECT id FROM students WHERE id = ?', {
          replacements: [studentId],
          type: QueryTypes.SELECT,
          transaction,
        });
        if (!student) {
          throw Object.assign(new Error(`Student ID ${studentId} not found`), { status: 404 });
        }

        const [existing] = await db.query(
          'SELECT id FROM marks WHERE student_id = ? AND LOWER(subject) = LOWER(?) AND LOWER(exam_term) = LOWER(?) LIMIT 1',
          {
            replacements: [studentId, subject, examTerm],
            type: QueryTypes.SELECT,
            transaction,
          }
        );

        if (existing) {
          await db.query(
            'UPDATE marks SET subject = ?, exam_term = ?, marks = ? WHERE id = ?',
            {
              replacements: [subject, examTerm, score, existing.id],
              type: QueryTypes.UPDATE,
              transaction,
            }
          );
          updated += 1;
        } else {
          await db.query(
            'INSERT INTO marks (student_id, subject, exam_term, marks) VALUES (?, ?, ?, ?)',
            {
              replacements: [studentId, subject, examTerm, score],
              type: QueryTypes.INSERT,
              transaction,
            }
          );
          created += 1;
        }
      }
    });

    res.json({
      saved: created + updated,
      created,
      updated,
      subject,
      exam_term: examTerm,
    });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ error: err.message });
    }
    console.error('Failed to bulk save marks:', err);
    res.status(500).json({ error: 'Failed to save bulk marks' });
  }
};
