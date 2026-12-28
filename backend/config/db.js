const fs = require('fs');
const path = require('path');
const { Sequelize, QueryTypes } = require('sequelize');

const dialect = (process.env.DB_DIALECT || 'sqlite').toLowerCase();
const sqlitePath = path.resolve(
  __dirname,
  '..',
  process.env.SQLITE_PATH || 'data/studentdb.sqlite'
);

let db;

if (dialect === 'mysql') {
  db = new Sequelize(
    process.env.DB_NAME || 'studentdb',
    process.env.DB_USER || '',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      dialect: 'mysql',
      logging: false,
    }
  );
} else {
  fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  db = new Sequelize({
    dialect: 'sqlite',
    storage: sqlitePath,
    logging: false,
  });
}

const sampleStudents = [
  { name: 'Arun Kumar', class: '10A' },
  { name: 'Divya Priya', class: '10A' },
  { name: 'Karthik Raja', class: '10B' },
  { name: 'Meena Sundar', class: '10B' },
  { name: 'Santhosh M', class: '10A' },
  { name: 'Lakshmi Narayanan', class: '10C' },
];

const sampleMarks = [
  ['Arun Kumar', 'Mathematics', 92],
  ['Arun Kumar', 'Science', 88],
  ['Arun Kumar', 'English', 84],
  ['Divya Priya', 'Mathematics', 96],
  ['Divya Priya', 'Science', 91],
  ['Divya Priya', 'English', 94],
  ['Karthik Raja', 'Mathematics', 73],
  ['Karthik Raja', 'Science', 68],
  ['Karthik Raja', 'English', 76],
  ['Meena Sundar', 'Mathematics', 81],
  ['Meena Sundar', 'Science', 79],
  ['Meena Sundar', 'English', 86],
  ['Santhosh M', 'Mathematics', 35],
  ['Santhosh M', 'Science', 54],
  ['Santhosh M', 'English', 62],
  ['Lakshmi Narayanan', 'Mathematics', 89],
  ['Lakshmi Narayanan', 'Science', 85],
  ['Lakshmi Narayanan', 'English', 90],
];

async function initializeDatabase() {
  await db.authenticate();

  if (dialect !== 'mysql') {
    await db.query('PRAGMA foreign_keys = ON;');
    await db.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(50) NOT NULL,
        class VARCHAR(10) NOT NULL
      );
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS marks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        subject VARCHAR(50) NOT NULL,
        marks INTEGER NOT NULL CHECK (marks BETWEEN 0 AND 100),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      );
    `);
    await db.query(
      'CREATE INDEX IF NOT EXISTS idx_marks_student_id ON marks (student_id);'
    );

    const [countRow] = await db.query('SELECT COUNT(*) AS count FROM students', {
      type: QueryTypes.SELECT,
    });
    if (Number(countRow.count) === 0) {
      const studentIdByName = new Map();
      for (const student of sampleStudents) {
        const result = await db.query(
          'INSERT INTO students (name, class) VALUES (?, ?)',
          { replacements: [student.name, student.class], type: QueryTypes.INSERT }
        );
        studentIdByName.set(student.name, result[0]);
      }
      for (const [studentName, subject, score] of sampleMarks) {
        const studentId = studentIdByName.get(studentName);
        if (studentId) {
          await db.query(
            'INSERT INTO marks (student_id, subject, marks) VALUES (?, ?, ?)',
            { replacements: [studentId, subject, score], type: QueryTypes.INSERT }
          );
        }
      }
      console.log('Loaded sample students and marks into SQLite.');
    }
  }
}

db.dialectName = dialect;
db.sqlitePath = sqlitePath;
db.initializeDatabase = initializeDatabase;

module.exports = db;
