import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Avatar from '../components/Avatar';
import { useToast } from '../components/ToastContext';

const STATUS_OPTIONS = ['Present', 'Absent', 'Leave'];

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function Attendance() {
  const [students, setStudents] = useState([]);
  const [summaryMap, setSummaryMap] = useState({});
  const [selectedDate, setSelectedDate] = useState(() => getTodayIso());
  const [classFilter, setClassFilter] = useState('');
  const [statusMap, setStatusMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const loadBaseData = useCallback(async () => {
    const [studentsRes, summaryRes] = await Promise.all([
      api.get('/students'),
      api.get('/attendance/summary'),
    ]);
    setStudents(studentsRes.data);
    const map = {};
    summaryRes.data.forEach((row) => {
      map[row.student_id] = row;
    });
    setSummaryMap(map);
  }, []);

  const loadDateAttendance = useCallback(async (date) => {
    const response = await api.get(`/attendance?date=${encodeURIComponent(date)}`);
    const nextMap = {};
    response.data.forEach((row) => {
      nextMap[row.student_id] = row.status;
    });
    setStatusMap(nextMap);
  }, []);

  useEffect(() => {
    Promise.all([loadBaseData(), loadDateAttendance(selectedDate)])
      .catch((error) => showToast(getErrorMessage(error), 'error'))
      .finally(() => setLoading(false));
  }, [loadBaseData, loadDateAttendance, selectedDate, showToast]);

  const classes = useMemo(
    () => Array.from(new Set(students.map((s) => s.class))).sort(),
    [students]
  );

  const visibleStudents = useMemo(() => {
    if (!classFilter) return students;
    return students.filter((s) => s.class === classFilter);
  }, [students, classFilter]);

  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    visibleStudents.forEach((student) => {
      const st = statusMap[student.id];
      if (st === 'Present') present += 1;
      else if (st === 'Absent') absent += 1;
      else if (st === 'Leave') leave += 1;
    });
    const marked = present + absent + leave;
    const rate = marked > 0 ? Math.round((present / marked) * 100) : null;
    return { present, absent, leave, marked, rate };
  }, [visibleStudents, statusMap]);

  const markAllPresent = () => {
    setStatusMap((prev) => {
      const updated = { ...prev };
      visibleStudents.forEach((student) => {
        updated[student.id] = 'Present';
      });
      return updated;
    });
  };

  const handleSave = async () => {
    const entries = visibleStudents
      .filter((student) => STATUS_OPTIONS.includes(statusMap[student.id]))
      .map((student) => ({
        student_id: student.id,
        status: statusMap[student.id],
      }));

    if (entries.length === 0) {
      showToast('Mark at least one student before saving.', 'error');
      return;
    }

    setSaving(true);
    try {
      const response = await api.post('/attendance/bulk', {
        date: selectedDate,
        entries,
      });
      await loadBaseData();
      showToast(
        `Attendance saved for ${selectedDate} (${response.data.saved} students).`
      );
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Daily register</p>
          <h1>Attendance</h1>
          <p className="text-muted-custom">
            Mark daily Present / Absent / Leave — attendance % automatically shows on student marksheets.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={loading || visibleStudents.length === 0}
            onClick={markAllPresent}
          >
            Mark All Present
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading || saving || visibleStudents.length === 0}
            onClick={handleSave}
          >
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="card app-card stat-card stat-accent-green">
            <span className="stat-label">Present</span>
            <strong className="stat-value">{stats.present}</strong>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card app-card stat-card">
            <span className="stat-label">Absent</span>
            <strong className="stat-value">{stats.absent}</strong>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card app-card stat-card">
            <span className="stat-label">Leave</span>
            <strong className="stat-value">{stats.leave}</strong>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="card app-card stat-card stat-accent-blue">
            <span className="stat-label">Day Rate</span>
            <strong className="stat-value">
              {stats.rate === null ? '—' : `${stats.rate}%`}
            </strong>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div className="pill-tabs" role="tablist" aria-label="Filter attendance by class">
          <button
            type="button"
            className={`pill-tab ${classFilter === '' ? 'is-active' : ''}`}
            onClick={() => setClassFilter('')}
          >
            All Classes ({students.length})
          </button>
          {classes.map((cls) => (
            <button
              type="button"
              key={cls}
              className={`pill-tab ${classFilter === cls ? 'is-active' : ''}`}
              onClick={() => setClassFilter(cls)}
            >
              {cls}
            </button>
          ))}
        </div>

        <div className="d-flex align-items-center gap-2">
          <label htmlFor="attendance-date" className="form-label mb-0 text-nowrap">Date:</label>
          <input
            id="attendance-date"
            type="date"
            className="form-control"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </div>
      </div>

      <div className="card app-card">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Student</th>
                <th>Class</th>
                <th>Status ({selectedDate})</th>
                <th className="text-end">Overall %</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="empty-state">Loading attendance...</td></tr>
              ) : visibleStudents.length === 0 ? (
                <tr><td colSpan="4" className="empty-state">No students found. Add students first.</td></tr>
              ) : visibleStudents.map((student) => {
                const currentStatus = statusMap[student.id] || '';
                const summary = summaryMap[student.id];
                return (
                  <tr key={student.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <Avatar name={student.name} size="sm" />
                        <div>
                          <strong>{student.name}</strong>
                          <div className="small text-muted-custom">
                            {student.roll_no ? `Roll ${student.roll_no}` : `ID #${student.id}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td><span className="class-chip">{student.class}</span></td>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        {STATUS_OPTIONS.map((option) => {
                          const active = currentStatus === option;
                          const colorClass =
                            option === 'Present'
                              ? 'att-present'
                              : option === 'Absent'
                                ? 'att-absent'
                                : 'att-leave';
                          return (
                            <button
                              type="button"
                              key={option}
                              className={`att-pill ${active ? `is-active ${colorClass}` : ''}`}
                              onClick={() =>
                                setStatusMap((prev) => ({
                                  ...prev,
                                  [student.id]: option,
                                }))
                              }
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="text-end">
                      {summary && summary.total > 0 ? (
                        <div>
                          <strong>{summary.percentage}%</strong>
                          <div className="small text-muted-custom">
                            {summary.present}/{summary.total} days
                          </div>
                        </div>
                      ) : (
                        <span className="small text-muted-custom">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default Attendance;
