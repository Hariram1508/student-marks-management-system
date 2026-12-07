import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

function Marks() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [subject, setSubject] = useState('');
  const [score, setScore] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    const [studentsResponse, marksResponse] = await Promise.all([
      api.get('/students'),
      api.get('/marks')
    ]);
    setStudents(studentsResponse.data);
    setMarks(marksResponse.data);
  };

  useEffect(() => {
    fetchData()
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const resetForm = () => {
    setStudentId('');
    setSubject('');
    setScore('');
    setEditingId(null);
  };

  const saveMark = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const mark = { student_id: Number(studentId), subject: subject.trim(), marks: Number(score) };
      if (editingId === null) {
        await api.post('/marks', mark);
      } else {
        await api.put(`/marks/${editingId}`, mark);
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
  };

  const deleteMark = async (mark) => {
    if (!window.confirm(`Delete the ${mark.subject} mark for ${mark.student_name}?`)) {
      return;
    }
    setError('');
    try {
      await api.delete(`/marks/${mark.id}`);
      await fetchData();
      if (editingId === mark.id) {
        resetForm();
      }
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
          <p className="text-muted">Record scores from 0 to 100 for each subject.</p>
        </div>
        <span className="count-badge">{marks.length} records</span>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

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
                    <select id="mark-student" className="form-select" required value={studentId}
                      onChange={(event) => setStudentId(event.target.value)}>
                      <option value="">Select a student</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>{student.name} - {student.class}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="mark-subject">Subject</label>
                    <input id="mark-subject" className="form-control" maxLength="50" required
                      value={subject} onChange={(event) => setSubject(event.target.value)} />
                  </div>
                  <div className="mb-4">
                    <label className="form-label" htmlFor="mark-score">Score</label>
                    <input id="mark-score" className="form-control" type="number" min="0" max="100" step="1" required
                      value={score} onChange={(event) => setScore(event.target.value)} />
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
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead><tr><th>Student</th><th>Subject</th><th>Score</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="4" className="empty-state">Loading marks...</td></tr>
                  ) : marks.length === 0 ? (
                    <tr><td colSpan="4" className="empty-state">No marks recorded yet.</td></tr>
                  ) : marks.map((mark) => (
                    <tr key={mark.id}>
                      <td><strong>{mark.student_name}</strong><div className="small text-muted">{mark.class_name}</div></td>
                      <td>{mark.subject}</td>
                      <td><span className="score-pill">{mark.marks} / 100</span></td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => editMark(mark)}>Edit</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteMark(mark)}>Delete</button>
                      </td>
                    </tr>
                  ))}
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
