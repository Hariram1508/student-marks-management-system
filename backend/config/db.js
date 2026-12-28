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
  { roll_no: '10A-01', name: 'Arun Kumar', class: '10A' },
  { roll_no: '10A-02', name: 'Divya Priya', class: '10A' },
  { roll_no: '10B-01', name: 'Karthik Raja', class: '10B' },
  { roll_no: '10B-02', name: 'Meena Sundar', class: '10B' },
  { roll_no: '10A-03', name: 'Santhosh M', class: '10A' },
  { roll_no: '10C-01', name: 'Lakshmi Narayanan', class: '10C' },
];

const sampleMarks = [
  ['Arun Kumar', 'Mathematics', 'Annual', 92],
  ['Arun Kumar', 'Science', 'Annual', 88],
  ['Arun Kumar', 'English', 'Annual', 84],
  ['Arun Kumar', 'Mathematics', 'Half-Yearly', 87],
  ['Arun Kumar', 'Science', 'Half-Yearly', 85],
  ['Divya Priya', 'Mathematics', 'Annual', 96],
  ['Divya Priya', 'Science', 'Annual', 91],
  ['Divya Priya', 'English', 'Annual', 94],
  ['Divya Priya', 'Mathematics', 'Half-Yearly', 93],
  ['Divya Priya', 'Science', 'Half-Yearly', 89],
  ['Karthik Raja', 'Mathematics', 'Annual', 73],
  ['Karthik Raja', 'Science', 'Annual', 68],
  ['Karthik Raja', 'English', 'Annual', 76],
  ['Meena Sundar', 'Mathematics', 'Annual', 81],
  ['Meena Sundar', 'Science', 'Annual', 79],
  ['Meena Sundar', 'English', 'Annual', 86],
  ['Santhosh M', 'Mathematics', 'Annual', 35],
  ['Santhosh M', 'Science', 'Annual', 54],
  ['Santhosh M', 'English', 'Annual', 62],
  ['Lakshmi Narayanan', 'Mathematics', 'Annual', 89],
  ['Lakshmi Narayanan', 'Science', 'Annual', 85],
  ['Lakshmi Narayanan', 'English', 'Annual', 90],
];

async function ensureSqliteColumn(tableName, columnName, definitionSql) {
  const columns = await db.query(`PRAGMA table_info(${tableName});`, {
    type: QueryTypes.SELECT,
  });
  const exists = columns.some((col) => col.name === columnName);
  if (!exists) {
    await db.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql};`);
  }
}

async function initializeDatabase() {
  await db.authenticate();

  if (dialect !== 'mysql') {
    await db.query('PRAGMA journal_mode = WAL;');
    await db.query('PRAGMA synchronous = NORMAL;');
    await db.query('PRAGMA foreign_keys = ON;');
    await db.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        roll_no VARCHAR(20),
        name VARCHAR(50) NOT NULL,
        class VARCHAR(10) NOT NULL
      );
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS marks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        subject VARCHAR(50) NOT NULL,
        exam_term VARCHAR(30) NOT NULL DEFAULT 'Annual',
        marks INTEGER NOT NULL CHECK (marks BETWEEN 0 AND 100),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      );
    `);

    // Safe non-destructive migrations for existing SQLite databases
    await ensureSqliteColumn('students', 'roll_no', 'VARCHAR(20)');
    await ensureSqliteColumn('marks', 'exam_term', "VARCHAR(30) NOT NULL DEFAULT 'Annual'");

    await db.query(
      'CREATE INDEX IF NOT EXISTS idx_marks_student_id ON marks (student_id);'
    );
    await db.query(
      'CREATE INDEX IF NOT EXISTS idx_marks_exam_term ON marks (exam_term);'
    );

    await db.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        date VARCHAR(10) NOT NULL,
        status VARCHAR(15) NOT NULL CHECK (status IN ('Present', 'Absent', 'Leave')),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        UNIQUE (student_id, date)
      );
    `);
    await db.query(
      'CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);'
    );

    const [countRow] = await db.query('SELECT COUNT(*) AS count FROM students', {
      type: QueryTypes.SELECT,
    });
    if (Number(countRow.count) === 0) {
      const studentIdByName = new Map();
      for (const student of sampleStudents) {
        const result = await db.query(
          'INSERT INTO students (roll_no, name, class) VALUES (?, ?, ?)',
          { replacements: [student.roll_no, student.name, student.class], type: QueryTypes.INSERT }
        );
        studentIdByName.set(student.name, result[0]);
      }
      for (const [studentName, subject, examTerm, score] of sampleMarks) {
        const studentId = studentIdByName.get(studentName);
        if (studentId) {
          await db.query(
            'INSERT INTO marks (student_id, subject, exam_term, marks) VALUES (?, ?, ?, ?)',
            { replacements: [studentId, subject, examTerm, score], type: QueryTypes.INSERT }
          );
        }
      }
      console.log('Loaded sample school students and multi-term marks into SQLite.');
    }
  }
}

db.dialectName = dialect;
db.sqlitePath = sqlitePath;
db.initializeDatabase = initializeDatabase;

module.exports = db;
