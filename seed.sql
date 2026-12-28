USE studentdb;

-- Optional sample data for testing the dashboard, marks, and reports.
-- Run this once after running schema.sql.

INSERT INTO students (name, class) VALUES
  ('Arun Kumar', '10A'),
  ('Divya Priya', '10A'),
  ('Karthik Raja', '10B'),
  ('Meena Sundar', '10B'),
  ('Santhosh M', '10A'),
  ('Lakshmi Narayanan', '10C');

INSERT INTO marks (student_id, subject, marks)
SELECT s.id, v.subject, v.marks
FROM students s
INNER JOIN (
  SELECT 'Arun Kumar' AS name, '10A' AS class, 'Mathematics' AS subject, 92 AS marks
  UNION ALL SELECT 'Arun Kumar', '10A', 'Science', 88
  UNION ALL SELECT 'Arun Kumar', '10A', 'English', 84
  UNION ALL SELECT 'Divya Priya', '10A', 'Mathematics', 96
  UNION ALL SELECT 'Divya Priya', '10A', 'Science', 91
  UNION ALL SELECT 'Divya Priya', '10A', 'English', 94
  UNION ALL SELECT 'Karthik Raja', '10B', 'Mathematics', 73
  UNION ALL SELECT 'Karthik Raja', '10B', 'Science', 68
  UNION ALL SELECT 'Karthik Raja', '10B', 'English', 76
  UNION ALL SELECT 'Meena Sundar', '10B', 'Mathematics', 81
  UNION ALL SELECT 'Meena Sundar', '10B', 'Science', 79
  UNION ALL SELECT 'Meena Sundar', '10B', 'English', 86
  UNION ALL SELECT 'Santhosh M', '10A', 'Mathematics', 35
  UNION ALL SELECT 'Santhosh M', '10A', 'Science', 54
  UNION ALL SELECT 'Santhosh M', '10A', 'English', 62
  UNION ALL SELECT 'Lakshmi Narayanan', '10C', 'Mathematics', 89
  UNION ALL SELECT 'Lakshmi Narayanan', '10C', 'Science', 85
  UNION ALL SELECT 'Lakshmi Narayanan', '10C', 'English', 90
) v ON s.name = v.name AND s.class = v.class;
