import React, { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Avatar from '../components/Avatar';
import StudentProfileModal from '../components/StudentProfileModal';
import { useToast } from '../components/ToastContext';
import { getStudentSummary } from '../utils/grades';
import { SCHOOL_CLASS_SUGGESTIONS } from '../utils/schoolConfig';

function Students() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [rollNo, setRollNo] = useState('');
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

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
      .catch((requestError) => showToast(getErrorMessage(requestError), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const classes = useMemo(
    () => Array.from(new Set(students.map((student) => student.class))).sort(),
    [students]
  );

  const rankById = useMemo(() => {
    const rows = students
      .map((student) => {
        const studentMarks = marks.filter((mark) => Number(mark.student_id) === Number(student.id));
        return { id: student.id, average: getStudentSummary(studentMarks).average };
      })
      .filter((row) => row.average !== null)
      .sort((a, b) => b.average - a.average);
    const map = new Map();
    rows.forEach((row, index) => map.set(row.id, index + 1));
    return map;
  }, [students, marks]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesClass = !classFilter || student.class === classFilter;
      const matchesQuery =
        !query ||
        student.name.toLowerCase().includes(query) ||
        (student.roll_no || '').toLowerCase().includes(query) ||
        String(student.id).includes(query) ||
        student.class.toLowerCase().includes(query);
      return matchesClass && matchesQuery;
    });
  }, [students, search, classFilter]);

  const resetForm = () => {
    setRollNo('');
    setName('');
    setClassName('');
    setEditingId(null);
  };

  const saveStudent = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const student = {
        roll_no: rollNo.trim(),
        name: name.trim(),
        className: className.trim(),
      };
      if (editingId === null) {
        await api.post('/students', student);
        showToast(`Added ${student.name} to class ${student.className}.`);
      } else {
        await api.put(`/students/${editingId}`, student);
        showToast(`Updated ${student.name}.`);
      }
      await fetchData();
      resetForm();
    } catch (requestError) {
      showToast(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const editStudent = (student) => {
    setRollNo(student.roll_no || '');
    setName(student.name);
    setClassName(student.class);
    setEditingId(student.id);
  };

  const deleteStudent = async (student) => {
    if (!window.confirm(`Delete ${student.name}? Their marks will also be deleted.`)) {
      return;
    }
    try {
      await api.delete(`/students/${student.id}`);
      await fetchData();
      if (editingId === student.id) {
        resetForm();
      }
      showToast(`Deleted ${student.name}.`);
    } catch (requestError) {
      showToast(getErrorMessage(requestError), 'error');
    }
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">School directory</p>
          <h1>Students</h1>
          <p className="text-muted-custom">Click any student to open their profile & printable marksheet.</p>
        </div>
        <span className="count-badge">{filteredStudents.length} of {students.length} students</span>
      </div>

      {classes.length > 0 && (
        <div className="pill-tabs mb-3" role="tablist" aria-label="Filter students by class">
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
      )}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card app-card">
            <div className="card-body">
              <h2 className="section-title">{editingId === null ? 'Enroll student' : 'Edit student'}</h2>
              <form onSubmit={saveStudent}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="student-roll">Roll Number (optional)</label>
                  <input
                    id="student-roll"
                    className="form-control"
                    maxLength="20"
                    placeholder="e.g. 10A-04"
                    value={rollNo}
                    onChange={(event) => setRollNo(event.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="student-name">Full name</label>
                  <input
                    id="student-name"
                    className="form-control"
                    maxLength="50"
                    placeholder="e.g. Arun Kumar"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label" htmlFor="student-class">Class & Section (LKG–12)</label>
                  <input
                    id="student-class"
                    className="form-control"
                    maxLength="10"
                    list="school-class-options"
                    placeholder="e.g. 1A, 5B, 10A, 12C"
                    required
                    value={className}
                    onChange={(event) => setClassName(event.target.value)}
                  />
                  <datalist id="school-class-options">
                    {SCHOOL_CLASS_SUGGESTIONS.map((cls) => (
                      <option key={cls} value={cls} />
                    ))}
                  </datalist>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-primary" type="submit" disabled={saving}>
                    {saving ? 'Saving…' : editingId === null ? 'Add student' : 'Save changes'}
                  </button>
                  {editingId !== null && (
                    <button className="btn btn-outline-secondary" type="button" onClick={resetForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card app-card">
            <div className="filter-bar">
              <input
                type="search"
                className="form-control"
                placeholder="Search by roll no, name, ID, or class..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Average</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="4" className="empty-state">Loading students…</td></tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">
                        {students.length === 0
                          ? 'No students yet. Add the first student.'
                          : 'No students match your search or class filter.'}
                      </td>
                    </tr>
                  ) : filteredStudents.map((student) => {
                    const studentMarks = marks.filter((m) => Number(m.student_id) === Number(student.id));
                    const summary = getStudentSummary(studentMarks);
                    return (
                      <tr key={student.id}>
                        <td>
                          <button
                            type="button"
                            className="student-link-btn"
                            onClick={() => setSelectedStudent(student)}
                          >
                            <Avatar name={student.name} size="sm" />
                            <div className="text-start">
                              <strong>{student.name}</strong>
                              <div className="small text-muted-custom">
                                {student.roll_no ? `Roll ${student.roll_no}` : `ID #${student.id}`}
                              </div>
                            </div>
                          </button>
                        </td>
                        <td><span className="class-chip">{student.class}</span></td>
                        <td>
                          {summary.average === null ? (
                            <span className="small text-muted-custom">No marks</span>
                          ) : (
                            <div className="d-flex align-items-center gap-2">
                              <strong>{summary.average.toFixed(1)}%</strong>
                              <span className={`grade-pill ${summary.gradeInfo.badgeClass}`}>
                                {summary.gradeInfo.grade}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="text-end text-nowrap">
                          <button
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => editStudent(student)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => deleteStudent(student)}
                          >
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

      {selectedStudent && (
        <StudentProfileModal
          student={selectedStudent}
          marks={marks}
          rank={rankById.get(selectedStudent.id) ?? null}
          examTermLabel="All Exams"
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </section>
  );
}

export default Students;
