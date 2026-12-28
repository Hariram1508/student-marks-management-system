import React, { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

function Students() {
  const [students, setStudents] = useState([]);
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchStudents = async () => {
    const response = await api.get('/students');
    setStudents(response.data);
  };

  useEffect(() => {
    fetchStudents()
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const classes = useMemo(
    () => Array.from(new Set(students.map((student) => student.class))).sort(),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesClass = !classFilter || student.class === classFilter;
      const matchesQuery =
        !query ||
        student.name.toLowerCase().includes(query) ||
        String(student.id).includes(query) ||
        student.class.toLowerCase().includes(query);
      return matchesClass && matchesQuery;
    });
  }, [students, search, classFilter]);

  const resetForm = () => {
    setName('');
    setClassName('');
    setEditingId(null);
  };

  const saveStudent = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const student = { name: name.trim(), className: className.trim() };
      if (editingId === null) {
        await api.post('/students', student);
        setSuccess(`Added ${student.name} to ${student.className}.`);
      } else {
        await api.put(`/students/${editingId}`, student);
        setSuccess(`Updated ${student.name}.`);
      }
      await fetchStudents();
      resetForm();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const editStudent = (student) => {
    setName(student.name);
    setClassName(student.class);
    setEditingId(student.id);
    setError('');
    setSuccess('');
  };

  const deleteStudent = async (student) => {
    if (!window.confirm(`Delete ${student.name}? Their marks will also be deleted.`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await api.delete(`/students/${student.id}`);
      await fetchStudents();
      if (editingId === student.id) {
        resetForm();
      }
      setSuccess(`Deleted ${student.name}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Manage records</p>
          <h1>Students</h1>
          <p className="text-muted">Add, search, filter, and maintain your student list.</p>
        </div>
        <span className="count-badge">{filteredStudents.length} of {students.length} students</span>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card app-card">
            <div className="card-body">
              <h2 className="section-title">{editingId === null ? 'Add a student' : 'Edit student'}</h2>
              <form onSubmit={saveStudent}>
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
                  <label className="form-label" htmlFor="student-class">Class</label>
                  <input
                    id="student-class"
                    className="form-control"
                    maxLength="10"
                    placeholder="e.g. 10A"
                    required
                    value={className}
                    onChange={(event) => setClassName(event.target.value)}
                  />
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
                placeholder="Search by name, ID, or class..."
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
            </div>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="3" className="empty-state">Loading students…</td></tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="empty-state">
                        {students.length === 0
                          ? 'No students yet. Add the first student.'
                          : 'No students match your search or class filter.'}
                      </td>
                    </tr>
                  ) : filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <strong>{student.name}</strong>
                        <div className="small text-muted">ID {student.id}</div>
                      </td>
                      <td>
                        <span className="class-chip">{student.class}</span>
                      </td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => editStudent(student)}>
                          Edit
                        </button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteStudent(student)}>
                          Delete
                        </button>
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

export default Students;
