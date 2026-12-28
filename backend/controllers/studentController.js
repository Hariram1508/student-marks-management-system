const db = require('../config/db');
const { QueryTypes } = require('sequelize');

function parseStudentInput(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const rawClass = body?.className ?? body?.class;
  const className = typeof rawClass === 'string' ? rawClass.trim() : '';
  const rawRollNo = body?.roll_no ?? body?.rollNo ?? '';
  const rollNo = typeof rawRollNo === 'string' ? rawRollNo.trim() : '';

  if (!name || !className) {
    return { error: 'Name and class are required' };
  }
  if (name.length > 50) {
    return { error: 'Name must be 50 characters or fewer' };
  }
  if (className.length > 10) {
    return { error: 'Class must be 10 characters or fewer' };
  }
  if (rollNo.length > 20) {
    return { error: 'Roll number must be 20 characters or fewer' };
  }

  return { name, className, rollNo: rollNo || null };
}

exports.getStudents = async (req, res) => {
  try {
    const students = await db.query(
      'SELECT id, roll_no, name, class FROM students ORDER BY class, name, id',
      { type: QueryTypes.SELECT }
    );
    res.json(students);
  } catch (err) {
    console.error('Failed to fetch students:', err);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
};

exports.getStudentById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'A valid student ID is required' });
  }

  try {
    const [student] = await db.query(
      'SELECT id, roll_no, name, class FROM students WHERE id = ?',
      { replacements: [id], type: QueryTypes.SELECT }
    );
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json(student);
  } catch (err) {
    console.error('Failed to fetch student:', err);
    res.status(500).json({ error: 'Failed to fetch student' });
  }
};

exports.addStudent = async (req, res) => {
  const parsed = parseStudentInput(req.body);
  if (parsed.error) {
    return res.status(400).json({ error: parsed.error });
  }

  try {
    const result = await db.query(
      'INSERT INTO students (roll_no, name, class) VALUES (?, ?, ?)',
      {
        replacements: [parsed.rollNo, parsed.name, parsed.className],
        type: QueryTypes.INSERT,
      }
    );
    res.status(201).json({
      id: result[0],
      roll_no: parsed.rollNo,
      name: parsed.name,
      class: parsed.className,
    });
  } catch (err) {
    console.error('Failed to add student:', err);
    res.status(500).json({ error: 'Failed to add student' });
  }
};

exports.updateStudent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'A valid student ID is required' });
  }

  const parsed = parseStudentInput(req.body);
  if (parsed.error) {
    return res.status(400).json({ error: parsed.error });
  }

  try {
    const [existingStudent] = await db.query('SELECT id FROM students WHERE id = ?', {
      replacements: [id],
      type: QueryTypes.SELECT,
    });
    if (!existingStudent) {
      return res.status(404).json({ error: 'Student not found' });
    }

    await db.query('UPDATE students SET roll_no = ?, name = ?, class = ? WHERE id = ?', {
      replacements: [parsed.rollNo, parsed.name, parsed.className, id],
      type: QueryTypes.UPDATE,
    });
    res.json({
      id,
      roll_no: parsed.rollNo,
      name: parsed.name,
      class: parsed.className,
    });
  } catch (err) {
    console.error('Failed to update student:', err);
    res.status(500).json({ error: 'Failed to update student' });
  }
};

exports.deleteStudent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'A valid student ID is required' });
  }

  try {
    const [existingStudent] = await db.query('SELECT id FROM students WHERE id = ?', {
      replacements: [id],
      type: QueryTypes.SELECT,
    });
    if (!existingStudent) {
      return res.status(404).json({ error: 'Student not found' });
    }

    await db.transaction(async (transaction) => {
      await db.query('DELETE FROM marks WHERE student_id = ?', {
        replacements: [id],
        type: QueryTypes.DELETE,
        transaction,
      });
      await db.query('DELETE FROM students WHERE id = ?', {
        replacements: [id],
        type: QueryTypes.DELETE,
        transaction,
      });
    });
    res.status(204).end();
  } catch (err) {
    console.error('Failed to delete student:', err);
    res.status(500).json({ error: 'Failed to delete student' });
  }
};
