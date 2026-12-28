import React, { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Avatar from '../components/Avatar';
import StudentProfileModal from '../components/StudentProfileModal';
import { DownloadIcon, PrinterIcon } from '../components/Icons';
import { useToast } from '../components/ToastContext';
import { downloadReportsCsv, getGradeInfo, getStudentSummary } from '../utils/grades';
import { EXAM_TERMS, getSchoolConfig } from '../utils/schoolConfig';

function Reports() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [termFilter, setTermFilter] = useState('');
  const [sortBy, setSortBy] = useState('rank');
  const [viewMode, setViewMode] = useState('cards');
  const [selectedReport, setSelectedReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const school = getSchoolConfig();

  useEffect(() => {
    Promise.all([api.get('/students'), api.get('/marks')])
      .then(([studentsResponse, marksResponse]) => {
        setStudents(studentsResponse.data);
        setMarks(marksResponse.data);
      })
      .catch((requestError) => showToast(getErrorMessage(requestError), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const classes = useMemo(
    () => Array.from(new Set(students.map((student) => student.class))).sort(),
    [students]
  );

  const availableTerms = useMemo(() => {
    const set = new Set([...EXAM_TERMS, ...marks.map((m) => m.exam_term || 'Annual')]);
    return Array.from(set).filter((term) => marks.some((m) => (m.exam_term || 'Annual') === term));
  }, [marks]);

  const termMarks = useMemo(() => {
    if (!termFilter) return marks;
    return marks.filter((mark) => (mark.exam_term || 'Annual') === termFilter);
  }, [marks, termFilter]);

  const rankedReports = useMemo(() => {
    const rows = students.map((student) => {
      const studentMarks = termMarks
        .filter((mark) => Number(mark.student_id) === Number(student.id))
        .sort((a, b) => a.subject.localeCompare(b.subject));
      return {
        student,
        studentMarks,
        summary: getStudentSummary(studentMarks, school.passMark),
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
  }, [students, termMarks, school.passMark]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = rankedReports.filter((row) => {
      const matchesClass = !classFilter || row.student.class === classFilter;
      const matchesQuery =
        !query ||
        row.student.name.toLowerCase().includes(query) ||
        (row.student.roll_no || '').toLowerCase().includes(query) ||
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

  const activeTermLabel = termFilter || 'All Exams';

  const handleExport = () => {
    downloadReportsCsv(filteredReports, activeTermLabel);
    showToast(`Exported report for ${activeTermLabel}.`);
  };

  return (
    <section className={selectedReport ? 'hide-when-printing-modal' : ''}>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Academic reports</p>
          <h1>Reports & Marksheets</h1>
          <p className="text-muted-custom">
            {school.schoolName} · AY {school.academicYear} · {activeTermLabel}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2 no-print">
          <button
            className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
            type="button"
            disabled={loading || filteredReports.length === 0}
            onClick={handleExport}
          >
            <DownloadIcon width={16} height={16} />
            Export CSV
          </button>
          <button
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            type="button"
            disabled={loading || filteredReports.length === 0}
            onClick={() => window.print()}
          >
            <PrinterIcon width={16} height={16} />
            Print All
          </button>
        </div>
      </div>

      {!loading && students.length > 0 && (
        <>
          <div className="d-flex flex-wrap justify-content-between gap-2 mb-3 no-print">
            <div className="pill-tabs" role="tablist" aria-label="Filter reports by class">
              <button
                type="button"
                className={`pill-tab ${classFilter === '' ? 'is-active' : ''}`}
                onClick={() => setClassFilter('')}
              >
                All Classes ({students.length})
              </button>
              {classes.map((cls) => {
                const count = students.filter((s) => s.class === cls).length;
                return (
                  <button
                    type="button"
                    key={cls}
                    className={`pill-tab ${classFilter === cls ? 'is-active' : ''}`}
                    onClick={() => setClassFilter(cls)}
                  >
                    {cls} ({count})
                  </button>
                );
              })}
            </div>

            {availableTerms.length > 0 && (
              <div className="pill-tabs" role="tablist" aria-label="Filter reports by exam term">
                <button
                  type="button"
                  className={`pill-tab ${termFilter === '' ? 'is-active' : ''}`}
                  onClick={() => setTermFilter('')}
                >
                  All Exams
                </button>
                {availableTerms.map((term) => (
                  <button
                    type="button"
                    key={term}
                    className={`pill-tab ${termFilter === term ? 'is-active' : ''}`}
                    onClick={() => setTermFilter(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>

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
            <div className="filter-bar align-items-center">
              <input
                type="search"
                className="form-control"
                placeholder="Search roll no, student, or class..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                className="form-select filter-select"
                aria-label="Sort reports"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
              >
                <option value="rank">Sort by rank</option>
                <option value="name">Sort by name</option>
              </select>
              <div className="view-toggle" role="group" aria-label="View mode">
                <button
                  type="button"
                  className={`view-toggle-btn ${viewMode === 'cards' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('cards')}
                >
                  Cards
                </button>
                <button
                  type="button"
                  className={`view-toggle-btn ${viewMode === 'table' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('table')}
                >
                  Table
                </button>
              </div>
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
      ) : viewMode === 'table' ? (
        <div className="card app-card">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Total</th>
                  <th>Average</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th className="text-end no-print">Marksheet</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((row) => (
                  <tr key={row.student.id}>
                    <td>
                      {row.rank !== null ? (
                        <span className={`rank-badge ${row.rank === 1 ? 'rank-top' : ''}`}>#{row.rank}</span>
                      ) : '—'}
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <Avatar name={row.student.name} size="sm" />
                        <div>
                          <strong>{row.student.name}</strong>
                          {row.student.roll_no && (
                            <div className="small text-muted-custom">Roll {row.student.roll_no}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td><span className="class-chip">{row.student.class}</span></td>
                    <td>{row.summary.count === 0 ? '—' : `${row.summary.total} / ${row.summary.maxTotal}`}</td>
                    <td><strong>{row.summary.average === null ? '—' : `${row.summary.average.toFixed(1)}%`}</strong></td>
                    <td>
                      {row.summary.count > 0 ? (
                        <span className={`grade-pill ${row.summary.gradeInfo.badgeClass}`}>
                          {row.summary.gradeInfo.grade}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          row.summary.status === 'Pass'
                            ? 'status-pass'
                            : row.summary.status === 'Fail'
                              ? 'status-fail'
                              : 'status-pending'
                        }`}
                      >
                        {row.summary.status}
                      </span>
                    </td>
                    <td className="text-end no-print">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => setSelectedReport(row)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {filteredReports.map((row) => {
            const { student, studentMarks, summary, rank } = row;
            return (
              <div className="col-md-6" key={student.id}>
                <article className="card app-card report-card h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                      <div className="d-flex align-items-start gap-3">
                        <Avatar name={student.name} size="md" />
                        <div>
                          <div className="d-flex align-items-center flex-wrap gap-2 mb-1">
                            {rank !== null && (
                              <span className={`rank-badge ${rank === 1 ? 'rank-top' : ''}`}>#{rank}</span>
                            )}
                            <h2 className="section-title mb-0">{student.name}</h2>
                          </div>
                          <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                            <span className="class-chip">{student.class}</span>
                            {student.roll_no && <span className="class-chip">Roll {student.roll_no}</span>}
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
                      </div>
                      <div className="average-score">
                        <strong>{summary.average === null ? '-' : `${summary.average.toFixed(1)}%`}</strong>
                        <span>
                          {summary.count === 0 ? 'No marks' : `${summary.total} / ${summary.maxTotal}`}
                        </span>
                      </div>
                    </div>

                    {studentMarks.length === 0 ? (
                      <p className="text-muted-custom mb-0">No marks recorded for {activeTermLabel}.</p>
                    ) : (
                      <div className="subject-chart-list mb-3">
                        {studentMarks.map((mark) => {
                          const gradeInfo = getGradeInfo(mark.marks, school.passMark);
                          return (
                            <div className="subject-bar-item" key={mark.id}>
                              <div className="d-flex justify-content-between align-items-center small mb-1">
                                <span className="fw-semibold">
                                  {mark.subject}
                                  {!termFilter && (
                                    <span className="text-muted-custom fw-normal ms-1">
                                      ({mark.exam_term || 'Annual'})
                                    </span>
                                  )}
                                </span>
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

                    <div className="pt-2 border-top-subtle d-flex justify-content-end no-print">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                        onClick={() => setSelectedReport(row)}
                      >
                        <PrinterIcon width={14} height={14} />
                        Open Marksheet
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}

      {selectedReport && (
        <StudentProfileModal
          student={selectedReport.student}
          marks={termMarks}
          rank={selectedReport.rank}
          examTermLabel={activeTermLabel}
          onClose={() => setSelectedReport(null)}
        />
      )}
    </section>
  );
}

export default Reports;
