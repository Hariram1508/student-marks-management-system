import { getSchoolConfig } from './schoolConfig';

export const PASS_MARK = 40;

export function getActivePassMark(override) {
  if (Number.isFinite(Number(override)) && Number(override) > 0) {
    return Number(override);
  }
  return getSchoolConfig().passMark || PASS_MARK;
}

export function getGradeInfo(score, passMarkOverride) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return { grade: '-', label: 'No marks', badgeClass: 'grade-neutral', passed: null };
  }

  const passMark = getActivePassMark(passMarkOverride);
  const value = Number(score);
  if (value < passMark) {
    return { grade: 'F', label: 'Fail', badgeClass: 'grade-fail', passed: false };
  }
  if (value >= 90) return { grade: 'A+', label: 'Pass', badgeClass: 'grade-excellent', passed: true };
  if (value >= 80) return { grade: 'A', label: 'Pass', badgeClass: 'grade-great', passed: true };
  if (value >= 70) return { grade: 'B', label: 'Pass', badgeClass: 'grade-good', passed: true };
  if (value >= 60) return { grade: 'C', label: 'Pass', badgeClass: 'grade-fair', passed: true };
  return { grade: 'D', label: 'Pass', badgeClass: 'grade-pass', passed: true };
}

export function getStudentSummary(studentMarks, passMarkOverride) {
  const passMark = getActivePassMark(passMarkOverride);
  if (!studentMarks || studentMarks.length === 0) {
    return {
      count: 0,
      total: 0,
      maxTotal: 0,
      average: null,
      hasFailedSubject: false,
      gradeInfo: getGradeInfo(null, passMark),
      status: 'Pending',
    };
  }

  const total = studentMarks.reduce((sum, mark) => sum + Number(mark.marks), 0);
  const maxTotal = studentMarks.length * 100;
  const average = total / studentMarks.length;
  const hasFailedSubject = studentMarks.some((mark) => Number(mark.marks) < passMark);
  const gradeInfo = getGradeInfo(average, passMark);

  return {
    count: studentMarks.length,
    total,
    maxTotal,
    average,
    hasFailedSubject,
    gradeInfo,
    status: hasFailedSubject ? 'Fail' : 'Pass',
  };
}

function escapeCsvCell(value) {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function downloadReportsCsv(reportRows, examTermLabel = 'All Exams') {
  const headers = ['Rank', 'Roll No', 'Student ID', 'Name', 'Class', 'Exam Term', 'Subjects', 'Total', 'Max Total', 'Average', 'Grade', 'Status'];
  const lines = [
    headers.join(','),
    ...reportRows.map((row) =>
      [
        row.rank ?? '-',
        row.student.roll_no || '-',
        row.student.id,
        row.student.name,
        row.student.class,
        examTermLabel,
        row.summary.count,
        row.summary.total,
        row.summary.maxTotal,
        row.summary.average === null ? '-' : row.summary.average.toFixed(1),
        row.summary.gradeInfo.grade,
        row.summary.status,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `school-marks-report-${examTermLabel.toLowerCase().replace(/\s+/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
