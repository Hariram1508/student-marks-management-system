import React, { useEffect, useState } from 'react';
import api from '../services/api';
import Avatar from './Avatar';
import { CloseIcon, GradCapIcon, PrinterIcon } from './Icons';
import { getGradeInfo, getStudentSummary } from '../utils/grades';
import { getSchoolConfig } from '../utils/schoolConfig';

function StudentProfileModal({ student, marks, rank, examTermLabel, onClose }) {
  const [attendanceInfo, setAttendanceInfo] = useState(null);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    document.body.classList.add('modal-open-lock');
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.classList.remove('modal-open-lock');
    };
  }, [onClose]);

  useEffect(() => {
    if (!student?.id) return;
    api.get('/attendance/summary')
      .then((res) => {
        const match = res.data.find((row) => Number(row.student_id) === Number(student.id));
        setAttendanceInfo(match || null);
      })
      .catch(() => setAttendanceInfo(null));
  }, [student?.id]);

  if (!student) return null;

  const school = getSchoolConfig();
  const studentMarks = marks
    .filter((mark) => Number(mark.student_id) === Number(student.id))
    .sort((a, b) => {
      const termCmp = (a.exam_term || 'Annual').localeCompare(b.exam_term || 'Annual');
      return termCmp !== 0 ? termCmp : a.subject.localeCompare(b.subject);
    });
  const summary = getStudentSummary(studentMarks, school.passMark);
  const today = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="modal-backdrop-custom" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
      <div className="modal-card-custom printable-sheet">
        <div className="modal-header-custom no-print">
          <h2 id="profile-modal-title" className="mb-0">
            Student Marksheet {examTermLabel ? `· ${examTermLabel}` : ''}
          </h2>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
              onClick={() => window.print()}
            >
              <PrinterIcon width={15} height={15} />
              Print Marksheet
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close modal"
              onClick={onClose}
            >
              <CloseIcon width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="marksheet-body">
          <div className="marksheet-official-header">
            <div className="d-flex align-items-center gap-3">
              <span className="brand-badge">
                <GradCapIcon width={20} height={20} />
              </span>
              <div>
                <div className="marksheet-kicker">
                  OFFICIAL ACADEMIC STATEMENT{examTermLabel ? ` — ${examTermLabel.toUpperCase()}` : ''}
                </div>
                <h3 className="mb-0">{school.schoolName}</h3>
                {school.tagline && <div className="small text-muted-custom">{school.tagline}</div>}
              </div>
            </div>
            <div className="text-end small text-muted-custom">
              {school.address && <div>{school.address}</div>}
              <div>Academic Year: <strong>{school.academicYear}</strong></div>
              <div>Issued: {today} · Pass Mark: {school.passMark}</div>
            </div>
          </div>

          <div className="marksheet-profile">
            <div className="d-flex align-items-center gap-3">
              <Avatar name={student.name} size="lg" />
              <div>
                <h4 className="mb-1">{student.name}</h4>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="class-chip">Class {student.class}</span>
                  {student.roll_no && <span className="class-chip">Roll {student.roll_no}</span>}
                  <span className="class-chip">ID #{student.id}</span>
                  {rank != null && (
                    <span className={`rank-badge ${rank === 1 ? 'rank-top' : ''}`}>Rank #{rank}</span>
                  )}
                  {attendanceInfo && attendanceInfo.total > 0 && (
                    <span className="class-chip">
                      Attendance: {attendanceInfo.percentage}% ({attendanceInfo.present}/{attendanceInfo.total})
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-end">
              <div className="marksheet-avg">
                {summary.average === null ? '—' : `${summary.average.toFixed(1)}%`}
              </div>
              <div className="d-flex justify-content-end gap-1 mt-1">
                {summary.count > 0 && (
                  <span className={`grade-pill ${summary.gradeInfo.badgeClass}`}>
                    Grade {summary.gradeInfo.grade}
                  </span>
                )}
                <span
                  className={`status-pill ${
                    summary.status === 'Pass'
                      ? 'status-pass'
                      : summary.status === 'Fail'
                        ? 'status-fail'
                        : 'status-pending'
                  }`}
                >
                  {summary.status}
                </span>
              </div>
            </div>
          </div>

          {studentMarks.length === 0 ? (
            <div className="empty-state">No marks recorded for this selection.</div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0 marksheet-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Exam Term</th>
                    <th>Score</th>
                    <th className="no-print">Progress</th>
                    <th>Grade</th>
                    <th className="text-end">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {studentMarks.map((mark) => {
                    const info = getGradeInfo(mark.marks, school.passMark);
                    return (
                      <tr key={mark.id}>
                        <td className="fw-semibold">{mark.subject}</td>
                        <td><span className="class-chip">{mark.exam_term || 'Annual'}</span></td>
                        <td><strong>{mark.marks}</strong> / 100</td>
                        <td className="no-print" style={{ minWidth: 120 }}>
                          <div className="score-bar-track">
                            <div
                              className={`score-bar-fill ${info.badgeClass}`}
                              style={{ width: `${Math.min(100, Math.max(0, Number(mark.marks)))}%` }}
                            />
                          </div>
                        </td>
                        <td><span className={`grade-pill ${info.badgeClass}`}>{info.grade}</span></td>
                        <td className="text-end">
                          <span className={`status-pill ${info.passed ? 'status-pass' : 'status-fail'}`}>
                            {info.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="2"><strong>Total ({summary.count} papers)</strong></td>
                    <td colSpan="4">
                      <strong>{summary.total} / {summary.maxTotal}</strong>
                      <span className="ms-3 text-muted-custom">Average: {summary.average.toFixed(1)}%</span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          <div className="marksheet-signatures">
            <div>
              <div className="sig-line" />
              <span>Class Teacher</span>
            </div>
            <div>
              <div className="sig-line" />
              <span>{school.principalName || 'Principal'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentProfileModal;
