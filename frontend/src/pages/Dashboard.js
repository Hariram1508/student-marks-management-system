import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { getGradeInfo, getStudentSummary } from '../utils/grades';

function Dashboard() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/students'), api.get('/marks')])
      .then(([studentsResponse, marksResponse]) => {
        setStudents(studentsResponse.data);
        setMarks(marksResponse.data);
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const classSet = new Set(students.map((student) => student.class));
    const overallAverage = marks.length
      ? marks.reduce((sum, mark) => sum + Number(mark.marks), 0) / marks.length
      : null;

    const studentRows = students
      .map((student) => {
        const studentMarks = marks.filter((mark) => Number(mark.student_id) === Number(student.id));
        return { student, summary: getStudentSummary(studentMarks) };
      })
      .filter((row) => row.summary.count > 0);

    const passedStudents = studentRows.filter((row) => row.summary.status === 'Pass').length;
    const passRate = studentRows.length ? (passedStudents / studentRows.length) * 100 : null;

    const topPerformers = [...studentRows]
      .sort((a, b) => (b.summary.average ?? -1) - (a.summary.average ?? -1))
      .slice(0, 5);

    const subjectMap = new Map();
    marks.forEach((mark) => {
      const key = mark.subject.trim();
      if (!subjectMap.has(key)) {
        subjectMap.set(key, { subject: key, total: 0, count: 0 });
      }
      const entry = subjectMap.get(key);
      entry.total += Number(mark.marks);
      entry.count += 1;
    });

    const subjectAverages = Array.from(subjectMap.values())
      .map((entry) => ({
        subject: entry.subject,
        average: entry.total / entry.count,
        count: entry.count,
      }))
      .sort((a, b) => b.average - a.average);

    return {
      totalClasses: classSet.size,
      overallAverage,
      passRate,
      passedStudents,
      gradedStudents: studentRows.length,
      topPerformers,
      subjectAverages,
    };
  }, [students, marks]);

  return (
    <section>
      <div className="dashboard-hero mb-4">
        <div>
          <p className="eyebrow">Student records, made simple</p>
          <h1>Student Marks Dashboard</h1>
          <p className="lead mb-0">
            Track students, record subject scores, check grades, and export clean reports in one place.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link className="btn btn-primary" to="/students">Manage students</Link>
          <Link className="btn btn-outline-primary" to="/marks">Record marks</Link>
          <Link className="btn btn-outline-secondary" to="/reports">View reports</Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="card app-card stat-card h-100">
            <span className="stat-label">Students</span>
            <strong className="stat-value">{loading ? '—' : students.length}</strong>
            <span className="stat-meta">
              {loading ? 'Loading...' : `${stats.totalClasses} ${stats.totalClasses === 1 ? 'class' : 'classes'}`}
            </span>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card app-card stat-card h-100">
            <span className="stat-label">Marks recorded</span>
            <strong className="stat-value">{loading ? '—' : marks.length}</strong>
            <span className="stat-meta">
              {loading ? 'Loading...' : `${stats.subjectAverages.length} subjects`}
            </span>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card app-card stat-card h-100">
            <span className="stat-label">Class average</span>
            <strong className="stat-value">
              {loading || stats.overallAverage === null ? '—' : `${stats.overallAverage.toFixed(1)}%`}
            </strong>
            <span className="stat-meta">
              {loading || stats.overallAverage === null
                ? 'No marks yet'
                : `Grade ${getGradeInfo(stats.overallAverage).grade}`}
            </span>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card app-card stat-card h-100">
            <span className="stat-label">Pass rate</span>
            <strong className="stat-value">
              {loading || stats.passRate === null ? '—' : `${stats.passRate.toFixed(0)}%`}
            </strong>
            <span className="stat-meta">
              {loading || stats.gradedStudents === 0
                ? 'Pass mark: 40+'
                : `${stats.passedStudents} of ${stats.gradedStudents} students`}
            </span>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card app-card h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="section-title mb-0">Top Performers</h2>
                <Link className="small text-decoration-none fw-semibold" to="/reports">
                  Full report →
                </Link>
              </div>
              {loading ? (
                <div className="empty-state">Loading leaderboard...</div>
              ) : stats.topPerformers.length === 0 ? (
                <div className="empty-state">
                  No marks recorded yet. Add students and marks to see top performers.
                </div>
              ) : (
                <div className="leaderboard-list">
                  {stats.topPerformers.map((row, index) => (
                    <div className="leaderboard-item" key={row.student.id}>
                      <div className="d-flex align-items-center gap-3">
                        <span className={`rank-badge ${index === 0 ? 'rank-top' : ''}`}>#{index + 1}</span>
                        <div>
                          <div className="fw-semibold">{row.student.name}</div>
                          <div className="small text-muted">
                            {row.student.class} · {row.summary.count} {row.summary.count === 1 ? 'subject' : 'subjects'}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <span className={`grade-pill ${row.summary.gradeInfo.badgeClass}`}>
                          {row.summary.gradeInfo.grade}
                        </span>
                        <strong className="score-number">{row.summary.average.toFixed(1)}%</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card app-card h-100">
            <div className="card-body">
              <h2 className="section-title mb-3">Subject Averages</h2>
              {loading ? (
                <div className="empty-state">Loading subjects...</div>
              ) : stats.subjectAverages.length === 0 ? (
                <div className="empty-state">Record subject marks to see performance trends.</div>
              ) : (
                <div className="subject-chart-list">
                  {stats.subjectAverages.map((entry) => {
                    const gradeInfo = getGradeInfo(entry.average);
                    return (
                      <div className="subject-bar-item" key={entry.subject}>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="fw-semibold">{entry.subject}</span>
                          <span className="text-muted">
                            {entry.average.toFixed(1)} / 100 ({entry.count})
                          </span>
                        </div>
                        <div className="score-bar-track">
                          <div
                            className={`score-bar-fill ${gradeInfo.badgeClass}`}
                            style={{ width: `${Math.min(100, Math.max(0, entry.average))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
