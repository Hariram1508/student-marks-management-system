require('dotenv').config();
const { QueryTypes } = require('sequelize');
const db = require('../config/db');

const ALL_CLASS_DATA = [
  {
    class: 'LKG',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Rhymes'],
    students: [
      { roll_no: 'LKG-01', name: 'Aarav K', scores: [92, 88, 90, 95, 96] },
      { roll_no: 'LKG-02', name: 'Nithya S', scores: [85, 91, 87, 89, 94] },
    ],
  },
  {
    class: 'UKG',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Rhymes'],
    students: [
      { roll_no: 'UKG-01', name: 'Diya R', scores: [94, 90, 88, 92, 95] },
      { roll_no: 'UKG-02', name: 'Rohan M', scores: [78, 82, 80, 85, 88] },
    ],
  },
  {
    class: '1A',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Computer'],
    students: [
      { roll_no: '1A-01', name: 'Harini P', scores: [90, 86, 92, 88, 91] },
      { roll_no: '1A-02', name: 'Vihaan T', scores: [76, 74, 82, 79, 84] },
    ],
  },
  {
    class: '2A',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Computer'],
    students: [
      { roll_no: '2A-01', name: 'Ananya V', scores: [88, 91, 85, 89, 93] },
      { roll_no: '2A-02', name: 'Kabir N', scores: [69, 72, 75, 70, 78] },
    ],
  },
  {
    class: '3A',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Computer'],
    students: [
      { roll_no: '3A-01', name: 'Keerthi D', scores: [93, 89, 95, 90, 92] },
      { roll_no: '3A-02', name: 'Surya B', scores: [81, 77, 84, 79, 86] },
    ],
  },
  {
    class: '4A',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Computer'],
    students: [
      { roll_no: '4A-01', name: 'Janani G', scores: [86, 90, 82, 88, 91] },
      { roll_no: '4A-02', name: 'Pranav L', scores: [72, 68, 76, 74, 80] },
    ],
  },
  {
    class: '5A',
    subjects: ['Tamil', 'English', 'Mathematics', 'EVS', 'Computer'],
    students: [
      { roll_no: '5A-01', name: 'Sneha K', scores: [91, 94, 89, 92, 95] },
      { roll_no: '5A-02', name: 'Deepak R', scores: [65, 70, 68, 72, 75] },
    ],
  },
  {
    class: '6A',
    subjects: ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'],
    students: [
      { roll_no: '6A-01', name: 'Pavithra M', scores: [87, 85, 90, 88, 84] },
      { roll_no: '6A-02', name: 'Ashwin S', scores: [74, 78, 80, 76, 72] },
    ],
  },
  {
    class: '7A',
    subjects: ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'],
    students: [
      { roll_no: '7A-01', name: 'Varsha P', scores: [92, 90, 86, 91, 89] },
      { roll_no: '7A-02', name: 'Gokul V', scores: [62, 66, 70, 64, 68] },
    ],
  },
  {
    class: '8A',
    subjects: ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'],
    students: [
      { roll_no: '8A-01', name: 'Swathi N', scores: [89, 88, 93, 90, 86] },
      { roll_no: '8A-02', name: 'Navin K', scores: [36, 58, 62, 55, 60] },
    ],
  },
  {
    class: '9A',
    subjects: ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'],
    students: [
      { roll_no: '9A-01', name: 'Abirami R', scores: [90, 92, 88, 91, 87] },
      { roll_no: '9A-02', name: 'Vignesh T', scores: [79, 75, 83, 77, 80] },
    ],
  },
  {
    class: '11A',
    subjects: ['Tamil', 'English', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
    students: [
      { roll_no: '11A-01', name: 'Shruti S', scores: [92, 90, 95, 91, 89, 96] },
      { roll_no: '11A-02', name: 'Dinesh P', scores: [78, 80, 82, 74, 76, 85] },
    ],
  },
  {
    class: '12A',
    subjects: ['Tamil', 'English', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
    students: [
      { roll_no: '12A-01', name: 'Kavya M', scores: [95, 93, 98, 94, 92, 97] },
      { roll_no: '12A-02', name: 'Sathish K', scores: [81, 79, 85, 77, 80, 88] },
    ],
  },
];

async function run() {
  await db.initializeDatabase();

  let addedStudents = 0;
  let addedMarks = 0;

  for (const group of ALL_CLASS_DATA) {
    for (const s of group.students) {
      let [existing] = await db.query(
        'SELECT id FROM students WHERE name = ? AND class = ? LIMIT 1',
        { replacements: [s.name, group.class], type: QueryTypes.SELECT }
      );

      let studentId;
      if (existing) {
        studentId = existing.id;
      } else {
        const res = await db.query(
          'INSERT INTO students (roll_no, name, class) VALUES (?, ?, ?)',
          { replacements: [s.roll_no, s.name, group.class], type: QueryTypes.INSERT }
        );
        studentId = res[0];
        addedStudents += 1;
      }

      for (let i = 0; i < group.subjects.length; i += 1) {
        const subject = group.subjects[i];
        const score = s.scores[i];
        const [markExists] = await db.query(
          'SELECT id FROM marks WHERE student_id = ? AND LOWER(subject) = LOWER(?) AND LOWER(exam_term) = LOWER(?) LIMIT 1',
          { replacements: [studentId, subject, 'Annual'], type: QueryTypes.SELECT }
        );
        if (!markExists) {
          await db.query(
            'INSERT INTO marks (student_id, subject, exam_term, marks) VALUES (?, ?, ?, ?)',
            { replacements: [studentId, subject, 'Annual', score], type: QueryTypes.INSERT }
          );
          addedMarks += 1;
        }
      }
    }
  }

  const [totals] = await db.query(
    `SELECT
       (SELECT COUNT(DISTINCT class) FROM students) AS totalClasses,
       (SELECT COUNT(*) FROM students) AS totalStudents,
       (SELECT COUNT(*) FROM marks) AS totalMarks`,
    { type: QueryTypes.SELECT }
  );

  console.log({ addedStudents, addedMarks, ...totals });
  await db.close();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
