const db = require('../config/db');
const { QueryTypes } = require('sequelize');

exports.getStudents = async (req, res) => {
  try {
    const students = await db.query('SELECT * FROM students ORDER BY name, id', { type: QueryTypes.SELECT });
    res.json(students);
  } catch (err) {
    console.error('Failed to fetch students:', err);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
};

exports.addStudent = async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const className = typeof req.body.className === 'string' ? req.body.className.trim() : '';
  if (!name || !className) {
    return res.status(400).json({ error: 'Name and class are required' });
  }

  try {
    const result = await db.query('INSERT INTO students (name, class) VALUES (?, ?)', {
      replacements: [name, className],
      type: QueryTypes.INSERT,
    });
    res.status(201).json({ id: result[0], name, class: className });
  } catch (err) {
    console.error('Failed to add student:', err);
    res.status(500).json({ error: 'Failed to add student' });
  }
};

exports.updateStudent = async (req, res) => {
  const id = Number(req.params.id);
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const className = typeof req.body.className === 'string' ? req.body.className.trim() : '';
  if (!Number.isInteger(id) || id < 1 || !name || !className) {
    return res.status(400).json({ error: 'A valid student ID, name, and class are required' });
  }

  try {
    const [existingStudent] = await db.query('SELECT id FROM students WHERE id = ?', {
      replacements: [id],
      type: QueryTypes.SELECT,
    });
    if (!existingStudent) {
      return res.status(404).json({ error: 'Student not found' });
    }

    await db.query('UPDATE students SET name = ?, class = ? WHERE id = ?', {
      replacements: [name, className, id],
      type: QueryTypes.UPDATE,
    });
    res.json({ id, name, class: className });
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