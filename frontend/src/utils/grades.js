export const PASS_MARK = 40;

export function getGradeInfo(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return { grade: '-', label: 'No marks', badgeClass: 'grade-neutral', passed: null };
  }

  const value = Number(score);
  if (value >= 90) return { grade: 'A+', label: 'Pass', badgeClass: 'grade-excellent', passed: true };
  if (value >= 80) return { grade: 'A', label: 'Pass', badgeClass: 'grade-great', passed: true };
  if (value >= 70) return { grade: 'B', label: 'Pass', badgeClass: 'grade-good', passed: true };
  if (value >= 60) return { grade: 'C', label: 'Pass', badgeClass: 'grade-fair', passed: true };
  if (value >= PASS_MARK) return { grade: 'D', label: 'Pass', badgeClass: 'grade-pass', passed: true };
  return { grade: 'F', label: 'Fail', badgeClass: 'grade-fail', passed: false };
}

export function getStudentSummary(studentMarks) {
  if (!studentMarks || studentMarks.length === 0) {
    return {
      count: 0,
      total: 0,
      maxTotal: 0,
      average: null,
      hasFailedSubject: false,
      gradeInfo: getGradeInfo(null),
      status: 'Pending',
    };
  }

  const total = studentMarks.reduce((sum, mark) => sum + Number(mark.marks), 0);
  const maxTotal = studentMarks.length * 100;
  const average = total / studentMarks.length;
  const hasFailedSubject = studentMarks.some((mark) => Number(mark.marks) < PASS_MARK);
  const gradeInfo = getGradeInfo(average);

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

export function downloadReportsCsv(reportRows) {
  const headers = ['Rank', 'Student ID', 'Name', 'Class', 'Subjects', 'Total', 'Max Total', 'Average', 'Grade', 'Status'];
  const lines = [
    headers.join(','),
    ...reportRows.map((row) =>
      [
        row.rank ?? '-',
        row.student.id,
        row.student.name,
        row.student.class,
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
  link.download = 'student-marks-report.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
