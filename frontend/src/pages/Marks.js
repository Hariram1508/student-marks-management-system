import React, { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { getGradeInfo } from '../utils/grades';

function Marks() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [subject, setSubject] = useState('');
  const [score, setScore] = useState('');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    const [studentsResponse, marksResponse] = await Promise.all([
      api.get('/students'),
      api.get('/marks'),
    ]);
    setStudents(studentsResponse.data);
    setMarks(marksResponse.data);
  };

  useEffect(() => {
    fetchData()
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(
    () => Array.from(new Set(marks.map((mark) => mark.subject))).sort(),
    [marks]
  );

  const filteredMarks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return marks.filter((mark) => {
      const matchesSubject = !subjectFilter || mark.subject === subjectFilter;
      const matchesQuery =
        !query ||
        mark.student_name.toLowerCase().includes(query) ||
        mark.class_name.toLowerCase().includes(query) ||
        mark.subject.toLowerCase().includes(query);
      return matchesSubject && matchesQuery;
    });
  }, [marks, search, subjectFilter]);

  const previewGrade = score === '' ? null : getGradeInfo(Number(score));

  const resetForm = () => {
    setStudentId('');
    setSubject('');
    setScore('');
    setEditingId(null);
  };

  const saveMark = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const mark = { student_id: Number(studentId), subject: subject.trim(), marks: Number(score) };
      if (editingId === null) {
        await api.post('/marks', mark);
        setSuccess(`Saved ${mark.subject} score (${mark.marks}/100).`);
      } else {
        await api.put(`/marks/${editingId}`, mark);
        setSuccess(`Updated ${mark.subject} score (${mark.marks}/100).`);
      }
      await fetchData();
      resetForm();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const editMark = (mark) => {
    setStudentId(String(mark.student_id));
    setSubject(mark.subject);
    setScore(String(mark.marks));
    setEditingId(mark.id);
    setError('');
    setSuccess('');
  };

  const deleteMark = async (mark) => {
    if (!window.confirm(`Delete the ${mark.subject} mark for ${mark.student_name}?`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await api.delete(`/marks/${mark.id}`);
      await fetchData();
      if (editingId === mark.id) {
        resetForm();
      }
      setSuccess(`Deleted ${mark.subject} mark for ${mark.student_name}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Academic records</p>
          <h1>Marks</h1>
          <p className="text-muted">Record scores from 0 to 100 with automatic grades (Pass mark: 40).</p>
        </div>
        <span className="count-badge">{filteredMarks.length} of {marks.length} records</span>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card app-card">
            <div className="card-body">
              <h2 className="section-title">{editingId === null ? 'Add a mark' : 'Edit mark'}</h2>
              {students.length === 0 && !loading ? (
                <p className="text-muted mb-0">Add a student before recording marks.</p>
              ) : (
                <form onSubmit={saveMark}>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="mark-student">Student</label>
                    <select
                      id="mark-student"
                      className="form-select"
                      required
                      value={studentId}
                      onChange={(event) => setStudentId(event.target.value)}
                    >
                      <option value="">Select a student</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.name} - {student.class}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="mark-subject">Subject</label>
                    <input
                      id="mark-subject"
                      className="form-control"
                      maxLength="50"
                      placeholder="e.g. Mathematics"
                      list="subject-suggestions"
                      required
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                    />
                    <datalist id="subject-suggestions">
                      {subjects.map((sub) => (
                        <option key={sub} value={sub} />
                      ))}
                    </datalist>
                  </div>
                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label mb-0" htmlFor="mark-score">Score (0–100)</label>
                      {previewGrade && (
                        <span className={`grade-pill ${previewGrade.badgeClass}`}>
                          {previewGrade.grade} · {previewGrade.label}
                        </span>
                      )}
                    </div>
                    <input
                      id="mark-score"
                      className="form-control"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      placeholder="e.g. 85"
                      required
                      value={score}
                      onChange={(event) => setScore(event.target.value)}
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button className="btn btn-primary" type="submit" disabled={saving}>
                      {saving ? 'Saving...' : editingId === null ? 'Add mark' : 'Save changes'}
                    </button>
                    {editingId !== null && (
                      <button className="btn btn-outline-secondary" type="button" onClick={resetForm}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card app-card">
            <div className="filter-bar">
              <input
                type="search"
                className="form-control"
                placeholder="Search by student, class, or subject..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                className="form-select filter-select"
                aria-label="Filter by subject"
                value={subjectFilter}
                onChange={(event) => setSubjectFilter(event.target.value)}
              >
                <option value="">All subjects</option>
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Subject</th>
                    <th>Score</th>
                    <th>Grade</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="5" className="empty-state">Loading marks...</td></tr>
                  ) : filteredMarks.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">
                        {marks.length === 0
                          ? 'No marks recorded yet.'
                          : 'No marks match your search or subject filter.'}
                      </td>
                    </tr>
                  ) : filteredMarks.map((mark) => {
                    const gradeInfo = getGradeInfo(mark.marks);
                    return (
                      <tr key={mark.id}>
                        <td>
                          <strong>{mark.student_name}</strong>
                          <div className="small text-muted">{mark.class_name}</div>
                        </td>
                        <td>{mark.subject}</td>
                        <td>
                          <span className="score-pill">{mark.marks} / 100</span>
                        </td>
                        <td>
                          <span className={`grade-pill ${gradeInfo.badgeClass}`}>
                            {gradeInfo.grade}
                          </span>
                        </td>
                        <td className="text-end text-nowrap">
                          <button className="btn btn-sm btn-outline-primary me-2" onClick={() => editMark(mark)}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteMark(mark)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Marks;
