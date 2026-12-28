const db = require('../config/db');
const { QueryTypes } = require('sequelize');

exports.getSummary = async (req, res) => {
  try {
    const [totals] = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM students) AS totalStudents,
         (SELECT COUNT(DISTINCT class) FROM students) AS totalClasses,
         (SELECT COUNT(*) FROM marks) AS totalMarks,
         (SELECT ROUND(AVG(marks), 1) FROM marks) AS classAverage`,
      { type: QueryTypes.SELECT }
    );

    const subjectAverages = await db.query(
      `SELECT subject, ROUND(AVG(marks), 1) AS average, COUNT(*) AS count
       FROM marks
       GROUP BY subject
       ORDER BY average DESC, subject ASC`,
      { type: QueryTypes.SELECT }
    );

    const topPerformers = await db.query(
      `SELECT s.id, s.name, s.class,
         COUNT(m.id) AS subjects,
         SUM(m.marks) AS total,
         ROUND(AVG(m.marks), 1) AS average,
         MIN(m.marks) AS lowestMark
       FROM students s
       INNER JOIN marks m ON m.student_id = s.id
       GROUP BY s.id, s.name, s.class
       ORDER BY average DESC, s.name ASC
       LIMIT 5`,
      { type: QueryTypes.SELECT }
    );

    res.json({
      totalStudents: Number(totals.totalStudents) || 0,
      totalClasses: Number(totals.totalClasses) || 0,
      totalMarks: Number(totals.totalMarks) || 0,
      classAverage: totals.classAverage === null ? null : Number(totals.classAverage),
      subjectAverages: subjectAverages.map((row) => ({
        subject: row.subject,
        average: Number(row.average),
        count: Number(row.count),
      })),
      topPerformers: topPerformers.map((row) => ({
        id: row.id,
        name: row.name,
        class: row.class,
        subjects: Number(row.subjects),
        total: Number(row.total),
        average: Number(row.average),
        passed: Number(row.lowestMark) >= 40,
      })),
    });
  } catch (err) {
    console.error('Failed to fetch report summary:', err);
    res.status(500).json({ error: 'Failed to fetch report summary' });
  }
};
