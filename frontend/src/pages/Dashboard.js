import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import Avatar from '../components/Avatar';
import StudentProfileModal from '../components/StudentProfileModal';
import { AwardIcon, BookIcon, TrendIcon, UsersIcon } from '../components/Icons';
import { useToast } from '../components/ToastContext';
import { getGradeInfo, getStudentSummary } from '../utils/grades';

const GRADE_ORDER = ['A+', 'A', 'B', 'C', 'D', 'F'];
const GRADE_COLORS = {
  'A+': '#16a34a',
  A: '#0284c7',
  B: '#7c3aed',
  C: '#ca8a04',
  D: '#ea580c',
  F: '#dc2626',
};

function PassFailDonut({ passed, failed }) {
  const total = passed + failed;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const passFraction = total > 0 ? passed / total : 0;
  const passDash = circumference * passFraction;
  const failDash = circumference - passDash;

  return (
    <div className="donut-wrap">
      <div className="donut-svg-box">
        <svg viewBox="0 0 140 140" className="donut-svg" role="img" aria-label={`Pass ${passed}, Fail ${failed}`}>
          <circle cx="70" cy="70" r={radius} className="donut-track" strokeWidth="18" fill="none" />
          {total > 0 && (
            <>
              <circle
                cx="70"
                cy="70"
                r={radius}
                stroke="#16a34a"
                strokeWidth="18"
                fill="none"
                strokeDasharray={`${passDash} ${circumference}`}
                strokeLinecap="butt"
                transform="rotate(-90 70 70)"
              />
              {failed > 0 && (
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="#dc2626"
                  strokeWidth="18"
                  fill="none"
                  strokeDasharray={`${failDash} ${circumference}`}
                  strokeDashoffset={-passDash}
                  strokeLinecap="butt"
                  transform="rotate(-90 70 70)"
                />
              )}
            </>
          )}
        </svg>
        <div className="donut-center">
          <strong>{total === 0 ? '—' : `${Math.round(passFraction * 100)}%`}</strong>
          <span>Pass Rate</span>
        </div>
      </div>

      <div className="donut-legend">
        <div className="legend-row">
          <span className="legend-dot" style={{ background: '#16a34a' }} />
          <span>Passed</span>
          <strong>{passed}</strong>
        </div>
        <div className="legend-row">
          <span className="legend-dot" style={{ background: '#dc2626' }} />
          <span>Failed</span>
          <strong>{failed}</strong>
        </div>
        <div className="legend-row">
          <span className="legend-dot" style={{ background: '#94a3b8' }} />
          <span>Graded</span>
          <strong>{total}</strong>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([api.get('/students'), api.get('/marks')])
      .then(([studentsResponse, marksResponse]) => {
        setStudents(studentsResponse.data);
        setMarks(marksResponse.data);
      })
      .catch((requestError) => showToast(getErrorMessage(requestError), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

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
    const failedStudents = studentRows.length - passedStudents;
    const passRate = studentRows.length ? (passedStudents / studentRows.length) * 100 : null;

    const rankedAll = [...studentRows].sort(
      (a, b) => (b.summary.average ?? -1) - (a.summary.average ?? -1)
    );
    const rankById = new Map();
    rankedAll.forEach((row, index) => rankById.set(row.student.id, index + 1));

    const topPerformers = rankedAll.slice(0, 5);

    const gradeCounts = Object.fromEntries(GRADE_ORDER.map((g) => [g, 0]));
    marks.forEach((mark) => {
      const info = getGradeInfo(mark.marks);
      if (gradeCounts[info.grade] !== undefined) {
        gradeCounts[info.grade] += 1;
      }
    });
    const maxGradeCount = Math.max(1, ...Object.values(gradeCounts));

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
      failedStudents,
      gradedStudents: studentRows.length,
      topPerformers,
      rankById,
      gradeCounts,
      maxGradeCount,
      subjectAverages,
    };
  }, [students, marks]);

  return (
    <section>
      <div className="dashboard-hero mb-4">
        <div>
          <p className="eyebrow">Academic overview</p>
          <h1>Welcome back</h1>
          <p className="lead mb-0">
            Track students, record marks, inspect grade distributions, and print official marksheets.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link className="btn btn-primary" to="/students">Manage students</Link>
          <Link className="btn btn-outline-primary" to="/marks">Record marks</Link>
          <Link className="btn btn-outline-secondary" to="/reports">View reports</Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="card app-card stat-card stat-accent-blue h-100">
            <div className="stat-icon-badge icon-blue"><UsersIcon width={18} height={18} /></div>
            <span className="stat-label">Students</span>
            <strong className="stat-value">{loading ? '—' : students.length}</strong>
            <span className="stat-meta">
              {loading ? 'Loading...' : `${stats.totalClasses} ${stats.totalClasses === 1 ? 'class' : 'classes'}`}
            </span>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="card app-card stat-card stat-accent-purple h-100">
            <div className="stat-icon-badge icon-purple"><BookIcon width={18} height={18} /></div>
            <span className="stat-label">Marks recorded</span>
            <strong className="stat-value">{loading ? '—' : marks.length}</strong>
            <span className="stat-meta">
              {loading ? 'Loading...' : `${stats.subjectAverages.length} subjects`}
            </span>
          </div>
        </div>
        <div className="col-6 col-xl-3">
          <div className="card app-card stat-card stat-accent-sky h-100">
            <div className="stat-icon-badge icon-sky"><TrendIcon width={18} height={18} /></div>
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
        <div className="col-6 col-xl-3">
          <div className="card app-card stat-card stat-accent-green h-100">
            <div className="stat-icon-badge icon-green"><AwardIcon width={18} height={18} /></div>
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

      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="card app-card h-100">
            <div className="card-body">
              <h2 className="section-title">Pass vs Fail</h2>
              {loading ? (
                <div className="empty-state">Loading chart...</div>
              ) : (
                <PassFailDonut passed={stats.passedStudents} failed={stats.failedStudents} />
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card app-card h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="section-title mb-0">Grade Distribution</h2>
                <span className="small text-muted-custom">{marks.length} total scores</span>
              </div>
              {loading ? (
                <div className="empty-state">Loading grades...</div>
              ) : marks.length === 0 ? (
                <div className="empty-state">Record marks to visualize grade distribution.</div>
              ) : (
                <div className="grade-chart">
                  {GRADE_ORDER.map((grade) => {
                    const count = stats.gradeCounts[grade];
                    const heightPct = (count / stats.maxGradeCount) * 100;
                    return (
                      <div className="grade-chart-col" key={grade}>
                        <span className="grade-chart-count">{count}</span>
                        <div className="grade-chart-track">
                          <div
                            className="grade-chart-bar"
                            style={{
                              height: `${count > 0 ? Math.max(12, heightPct) : 0}%`,
                              backgroundColor: GRADE_COLORS[grade],
                            }}
                          />
                        </div>
                        <span className="grade-chart-label">{grade}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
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
                <div className="empty-state">Add students and marks to see top performers.</div>
              ) : (
                <div className="leaderboard-list">
                  {stats.topPerformers.map((row, index) => (
                    <button
                      type="button"
                      className="leaderboard-item leaderboard-btn"
                      key={row.student.id}
                      onClick={() => setSelectedStudent(row.student)}
                    >
                      <div className="d-flex align-items-center gap-3 text-start">
                        <span className={`rank-badge ${index === 0 ? 'rank-top' : ''}`}>#{index + 1}</span>
                        <Avatar name={row.student.name} size="sm" />
                        <div>
                          <div className="fw-semibold">{row.student.name}</div>
                          <div className="small text-muted-custom">
                            Class {row.student.class} · {row.summary.count} subjects
                          </div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <span className={`grade-pill ${row.summary.gradeInfo.badgeClass}`}>
                          {row.summary.gradeInfo.grade}
                        </span>
                        <strong className="score-number">{row.summary.average.toFixed(1)}%</strong>
                      </div>
                    </button>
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
                <div className="empty-state">Record subject marks to see trends.</div>
              ) : (
                <div className="subject-chart-list">
                  {stats.subjectAverages.map((entry) => {
                    const gradeInfo = getGradeInfo(entry.average);
                    return (
                      <div className="subject-bar-item" key={entry.subject}>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="fw-semibold">{entry.subject}</span>
                          <span className="text-muted-custom">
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

      {selectedStudent && (
        <StudentProfileModal
          student={selectedStudent}
          marks={marks}
          rank={stats.rankById.get(selectedStudent.id) ?? null}
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </section>
  );
}

export default Dashboard;
