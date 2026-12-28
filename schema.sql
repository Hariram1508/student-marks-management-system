CREATE DATABASE IF NOT EXISTS studentdb;

USE studentdb;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  roll_no VARCHAR(20) NULL,
  name VARCHAR(50) NOT NULL,
  class VARCHAR(10) NOT NULL
);

CREATE TABLE IF NOT EXISTS marks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  subject VARCHAR(50) NOT NULL,
  exam_term VARCHAR(30) NOT NULL DEFAULT 'Annual',
  marks INT NOT NULL,
  CONSTRAINT chk_marks_score CHECK (marks BETWEEN 0 AND 100),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  INDEX idx_marks_student_id (student_id),
  INDEX idx_marks_exam_term (exam_term)
);

CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  date VARCHAR(10) NOT NULL,
  status VARCHAR(15) NOT NULL,
  CONSTRAINT chk_attendance_status CHECK (status IN ('Present', 'Absent', 'Leave')),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE KEY uq_attendance_student_date (student_id, date),
  INDEX idx_attendance_date (date)
);
