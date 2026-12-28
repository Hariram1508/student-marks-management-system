import React, { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { downloadReportsCsv, getGradeInfo, getStudentSummary } from '../utils/grades';

function Reports() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sortBy, setSortBy] = useState('rank');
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

  const classes = useMemo(
    () => Array.from(new Set(students.map((student) => student.class))).sort(),
    [students]
  );

  const rankedReports = useMemo(() => {
    const rows = students.map((student) => {
      const studentMarks = marks
        .filter((mark) => Number(mark.student_id) === Number(student.id))
        .sort((a, b) => a.subject.localeCompare(b.subject));
      return {
        student,
        studentMarks,
        summary: getStudentSummary(studentMarks),
      };
    });

    const sortedByScore = [...rows]
      .filter((row) => row.summary.average !== null)
      .sort((a, b) => b.summary.average - a.summary.average);

    const rankMap = new Map();
    sortedByScore.forEach((row, index) => {
      rankMap.set(row.student.id, index + 1);
    });

    return rows.map((row) => ({
      ...row,
      rank: rankMap.get(row.student.id) ?? null,
    }));
  }, [students, marks]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = rankedReports.filter((row) => {
      const matchesClass = !classFilter || row.student.class === classFilter;
      const matchesQuery =
        !query ||
        row.student.name.toLowerCase().includes(query) ||
        row.student.class.toLowerCase().includes(query);
      return matchesClass && matchesQuery;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.student.name.localeCompare(b.student.name));
    }

    return [...list].sort((a, b) => {
      if (a.summary.average === null && b.summary.average === null) {
        return a.student.name.localeCompare(b.student.name);
      }
      if (a.summary.average === null) return 1;
      if (b.summary.average === null) return -1;
      return b.summary.average - a.summary.average;
    });
  }, [rankedReports, search, classFilter, sortBy]);

  const summaryStats = useMemo(() => {
    const graded = filteredReports.filter((row) => row.summary.average !== null);
    const overallAverage = graded.length
      ? graded.reduce((sum, row) => sum + row.summary.average, 0) / graded.length
      : null;
    const highestAverage = graded.length
      ? Math.max(...graded.map((row) => row.summary.average))
      : null;
    const passCount = graded.filter((row) => row.summary.status === 'Pass').length;

    return {
      totalStudents: filteredReports.length,
      overallAverage,
      highestAverage,
      passCount,
      gradedCount: graded.length,
    };
  }, [filteredReports]);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Class performance</p>
          <h1>Reports</h1>
          <p className="text-muted">Review totals, averages, grades, ranks, and pass/fail status.</p>
        </div>
        <div className="d-flex flex-wrap gap-2 no-print">
          <button
            className="btn btn-outline-primary"
            type="button"
            disabled={loading || filteredReports.length === 0}
            onClick={() => downloadReportsCsv(filteredReports)}
          >
            Export CSV
          </button>
          <button
            className="btn btn-primary"
            type="button"
            disabled={loading || filteredReports.length === 0}
            onClick={() => window.print()}
          >
            Print Report
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {!loading && students.length > 0 && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3">
              <div className="card app-card stat-card">
                <span className="stat-label">Students shown</span>
                <strong className="stat-value">{summaryStats.totalStudents}</strong>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="card app-card stat-card">
                <span className="stat-label">Average score</span>
                <strong className="stat-value">
                  {summaryStats.overallAverage === null ? '—' : `${summaryStats.overallAverage.toFixed(1)}%`}
                </strong>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="card app-card stat-card">
                <span className="stat-label">Highest average</span>
                <strong className="stat-value">
                  {summaryStats.highestAverage === null ? '—' : `${summaryStats.highestAverage.toFixed(1)}%`}
                </strong>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="card app-card stat-card">
                <span className="stat-label">Passed</span>
                <strong className="stat-value">
                  {summaryStats.gradedCount === 0
                    ? '—'
                    : `${summaryStats.passCount} / ${summaryStats.gradedCount}`}
                </strong>
              </div>
            </div>
          </div>

          <div className="card app-card mb-4 no-print">
            <div className="filter-bar">
              <input
                type="search"
                className="form-control"
                placeholder="Search student or class..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                className="form-select filter-select"
                aria-label="Filter by class"
                value={classFilter}
                onChange={(event) => setClassFilter(event.target.value)}
              >
                <option value="">All classes</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
              <select
                className="form-select filter-select"
                aria-label="Sort reports"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
              >
                <option value="rank">Sort by rank</option>
                <option value="name">Sort by name</option>
              </select>
            </div>
          </div>
        </>
      )}

      {loading ? (
        <div className="card app-card empty-state">Loading reports...</div>
      ) : students.length === 0 ? (
        <div className="card app-card empty-state">No students available. Add students to get started.</div>
      ) : filteredReports.length === 0 ? (
        <div className="card app-card empty-state">No reports match your search or filter.</div>
      ) : (
        <div className="row g-4">
          {filteredReports.map(({ student, studentMarks, summary, rank }) => (
            <div className="col-md-6" key={student.id}>
              <article className="card app-card report-card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        {rank !== null && (
                          <span className={`rank-badge ${rank === 1 ? 'rank-top' : ''}`}>#{rank}</span>
                        )}
                        <h2 className="section-title mb-0">{student.name}</h2>
                      </div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                        <span className="class-chip">{student.class}</span>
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
                        {summary.count > 0 && (
                          <span className={`grade-pill ${summary.gradeInfo.badgeClass}`}>
                            Grade {summary.gradeInfo.grade}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="average-score">
                      <strong>{summary.average === null ? '-' : `${summary.average.toFixed(1)}%`}</strong>
                      <span>
                        {summary.count === 0 ? 'No marks' : `${summary.total} / ${summary.maxTotal}`}
                      </span>
                    </div>
                  </div>

                  {studentMarks.length === 0 ? (
                    <p className="text-muted mb-0">No marks recorded.</p>
                  ) : (
                    <div className="subject-chart-list">
                      {studentMarks.map((mark) => {
                        const gradeInfo = getGradeInfo(mark.marks);
                        return (
                          <div className="subject-bar-item" key={mark.id}>
                            <div className="d-flex justify-content-between align-items-center small mb-1">
                              <span className="fw-semibold">{mark.subject}</span>
                              <span className="d-flex align-items-center gap-2">
                                <span className={`grade-dot ${gradeInfo.badgeClass}`}>{gradeInfo.grade}</span>
                                <strong>{mark.marks} / 100</strong>
                              </span>
                            </div>
                            <div className="score-bar-track">
                              <div
                                className={`score-bar-fill ${gradeInfo.badgeClass}`}
                                style={{ width: `${Math.min(100, Math.max(0, Number(mark.marks)))}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Reports;
