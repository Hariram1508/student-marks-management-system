import React, { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Avatar from '../components/Avatar';
import { useToast } from '../components/ToastContext';
import { getGradeInfo } from '../utils/grades';
import { EXAM_TERMS, getSchoolConfig, getSuggestedSubjects } from '../utils/schoolConfig';

function Marks() {
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState([]);
  const [entryMode, setEntryMode] = useState('single'); // 'single' | 'bulk'

  // Single entry state
  const [studentId, setStudentId] = useState('');
  const [subject, setSubject] = useState('');
  const [examTerm, setExamTerm] = useState('Annual');
  const [score, setScore] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Bulk class entry state
  const [bulkClass, setBulkClass] = useState('');
  const [bulkTerm, setBulkTerm] = useState('Annual');
  const [bulkSubject, setBulkSubject] = useState('');
  const [bulkScores, setBulkScores] = useState({});

  // Filters
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [termFilter, setTermFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const school = getSchoolConfig();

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

  useEffect(() => {
    if (!bulkClass && classes.length > 0) {
      setBulkClass(classes[0]);
    }
  }, [classes, bulkClass]);

  const subjects = useMemo(
    () => Array.from(new Set(marks.map((mark) => mark.subject))).sort(),
    [marks]
  );

  const selectedStudentClass = useMemo(() => {
    const found = students.find((s) => String(s.id) === String(studentId));
    return found ? found.class : '';
  }, [students, studentId]);

  const singleSubjectSuggestions = useMemo(() => {
    const presets = getSuggestedSubjects(selectedStudentClass);
    return Array.from(new Set([...presets, ...subjects]));
  }, [selectedStudentClass, subjects]);

  const bulkSubjectSuggestions = useMemo(() => {
    const presets = getSuggestedSubjects(bulkClass);
    return Array.from(new Set([...presets, ...subjects]));
  }, [bulkClass, subjects]);

  const availableTerms = useMemo(() => {
    const set = new Set([...EXAM_TERMS, ...marks.map((m) => m.exam_term || 'Annual')]);
    return Array.from(set);
  }, [marks]);

  const bulkStudents = useMemo(
    () => students.filter((student) => student.class === bulkClass),
    [students, bulkClass]
  );

  // Pre-fill existing scores whenever class, subject, or term changes in bulk mode
  useEffect(() => {
    if (entryMode !== 'bulk' || !bulkClass || !bulkSubject.trim()) {
      setBulkScores({});
      return;
    }
    const targetSubject = bulkSubject.trim().toLowerCase();
    const targetTerm = bulkTerm.toLowerCase();
    const prefilled = {};
    bulkStudents.forEach((student) => {
      const existing = marks.find(
        (m) =>
          Number(m.student_id) === Number(student.id) &&
          m.subject.toLowerCase() === targetSubject &&
          (m.exam_term || 'Annual').toLowerCase() === targetTerm
      );
      prefilled[student.id] = existing ? String(existing.marks) : '';
    });
    setBulkScores(prefilled);
  }, [entryMode, bulkClass, bulkSubject, bulkTerm, bulkStudents, marks]);

  const filteredMarks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return marks.filter((mark) => {
      const markTerm = mark.exam_term || 'Annual';
      const matchesSubject = !subjectFilter || mark.subject === subjectFilter;
      const matchesTerm = !termFilter || markTerm === termFilter;
      const matchesQuery =
        !query ||
        mark.student_name.toLowerCase().includes(query) ||
        (mark.roll_no || '').toLowerCase().includes(query) ||
        mark.class_name.toLowerCase().includes(query) ||
        mark.subject.toLowerCase().includes(query);
      return matchesSubject && matchesTerm && matchesQuery;
    });
  }, [marks, search, subjectFilter, termFilter]);

  const previewGrade = score === '' ? null : getGradeInfo(Number(score), school.passMark);

  const resetForm = () => {
    setStudentId('');
    setSubject('');
    setScore('');
    setEditingId(null);
  };

  const saveMark = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const mark = {
        student_id: Number(studentId),
        subject: subject.trim(),
        exam_term: examTerm,
        marks: Number(score),
      };
      if (editingId === null) {
        await api.post('/marks', mark);
        showToast(`Saved ${mark.subject} (${mark.exam_term}): ${mark.marks}/100.`);
      } else {
        await api.put(`/marks/${editingId}`, mark);
        showToast(`Updated ${mark.subject} (${mark.exam_term}): ${mark.marks}/100.`);
      }
      await fetchData();
      resetForm();
    } catch (requestError) {
      showToast(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveBulkMarks = async (event) => {
    event.preventDefault();
    const cleanSubject = bulkSubject.trim();
    if (!cleanSubject) {
      showToast('Please enter or select a subject name.', 'error');
      return;
    }

    const entries = bulkStudents
      .map((student) => ({
        student_id: student.id,
        marks: bulkScores[student.id],
      }))
      .filter((entry) => entry.marks !== '' && entry.marks !== undefined && entry.marks !== null);

    if (entries.length === 0) {
      showToast('Enter at least one student mark before saving.', 'error');
      return;
    }

    setSaving(true);
    try {
      const response = await api.post('/marks/bulk', {
        subject: cleanSubject,
        exam_term: bulkTerm,
        entries,
      });
      await fetchData();
      showToast(
        `Saved ${response.data.saved} ${cleanSubject} (${bulkTerm}) marks — ${response.data.created} new, ${response.data.updated} updated.`
      );
    } catch (requestError) {
      showToast(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const editMark = (mark) => {
    setEntryMode('single');
    setStudentId(String(mark.student_id));
    setSubject(mark.subject);
    setExamTerm(mark.exam_term || 'Annual');
    setScore(String(mark.marks));
    setEditingId(mark.id);
  };

  const deleteMark = async (mark) => {
    if (!window.confirm(`Delete the ${mark.exam_term || 'Annual'} ${mark.subject} mark for ${mark.student_name}?`)) {
      return;
    }
    try {
      await api.delete(`/marks/${mark.id}`);
      await fetchData();
      if (editingId === mark.id) {
        resetForm();
      }
      showToast(`Deleted ${mark.subject} mark for ${mark.student_name}.`);
    } catch (requestError) {
      showToast(getErrorMessage(requestError), 'error');
    }
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Exam management</p>
          <h1>Marks & Exams</h1>
          <p className="text-muted-custom">
            Enter single marks or bulk class-wise marks by exam term (Pass mark: {school.passMark}).
          </p>
        </div>
        <div className="view-toggle" role="group" aria-label="Entry mode">
          <button
            type="button"
            className={`view-toggle-btn ${entryMode === 'single' ? 'is-active' : ''}`}
            onClick={() => setEntryMode('single')}
          >
            Single Entry
          </button>
          <button
            type="button"
            className={`view-toggle-btn ${entryMode === 'bulk' ? 'is-active' : ''}`}
            onClick={() => setEntryMode('bulk')}
          >
            Bulk Class Entry
          </button>
        </div>
      </div>

      {entryMode === 'bulk' ? (
        <div className="card app-card">
          <div className="card-body">
            <h2 className="section-title">Bulk Class-wise Marks Entry</h2>
            {classes.length === 0 ? (
              <div className="empty-state">Add students first to use Bulk Class Entry.</div>
            ) : (
              <form onSubmit={saveBulkMarks}>
                <div className="row g-3 mb-4">
                  <div className="col-md-3">
                    <label className="form-label" htmlFor="bulk-class">Class</label>
                    <select
                      id="bulk-class"
                      className="form-select"
                      value={bulkClass}
                      onChange={(event) => setBulkClass(event.target.value)}
                    >
                      {classes.map((cls) => (
                        <option key={cls} value={cls}>Class {cls}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label" htmlFor="bulk-term">Exam Term</label>
                    <select
                      id="bulk-term"
                      className="form-select"
                      value={bulkTerm}
                      onChange={(event) => setBulkTerm(event.target.value)}
                    >
                      {availableTerms.map((term) => (
                        <option key={term} value={term}>{term}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" htmlFor="bulk-subject">Subject</label>
                    <input
                      id="bulk-subject"
                      className="form-control"
                      maxLength="50"
                      list="bulk-subject-suggestions"
                      placeholder="Select or type subject..."
                      required
                      value={bulkSubject}
                      onChange={(event) => setBulkSubject(event.target.value)}
                    />
                    <datalist id="bulk-subject-suggestions">
                      {bulkSubjectSuggestions.map((sub) => (
                        <option key={sub} value={sub} />
                      ))}
                    </datalist>
                  </div>
                  <div className="col-md-2 d-flex align-items-end">
                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                      disabled={saving || !bulkSubject.trim()}
                    >
                      {saving ? 'Saving...' : 'Save All'}
                    </button>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2 mb-3">
                  <span className="small text-muted-custom align-self-center me-1">Quick subjects:</span>
                  {getSuggestedSubjects(bulkClass).map((sub) => (
                    <button
                      type="button"
                      key={sub}
                      className={`pill-tab ${bulkSubject.toLowerCase() === sub.toLowerCase() ? 'is-active' : ''}`}
                      onClick={() => setBulkSubject(sub)}
                    >
                      {sub}
                    </button>
                  ))}
                </div>

                <div className="table-responsive border rounded-3">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Roll / ID</th>
                        <th>Student</th>
                        <th style={{ width: 170 }}>Score (0–100)</th>
                        <th>Live Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkStudents.map((student) => {
                        const val = bulkScores[student.id] ?? '';
                        const info = val === '' ? null : getGradeInfo(Number(val), school.passMark);
                        return (
                          <tr key={student.id}>
                            <td className="text-muted-custom fw-semibold">
                              {student.roll_no || `#${student.id}`}
                            </td>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <Avatar name={student.name} size="sm" />
                                <strong>{student.name}</strong>
                              </div>
                            </td>
                            <td>
                              <input
                                type="number"
                                className="form-control"
                                min="0"
                                max="100"
                                step="1"
                                placeholder="—"
                                value={val}
                                onChange={(event) =>
                                  setBulkScores((prev) => ({
                                    ...prev,
                                    [student.id]: event.target.value,
                                  }))
                                }
                              />
                            </td>
                            <td>
                              {info ? (
                                <span className={`grade-pill ${info.badgeClass}`}>
                                  {info.grade} · {info.label}
                                </span>
                              ) : (
                                <span className="small text-muted-custom">Not entered</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="pill-tabs mb-3" role="tablist" aria-label="Filter marks by exam term">
            <button
              type="button"
              className={`pill-tab ${termFilter === '' ? 'is-active' : ''}`}
              onClick={() => setTermFilter('')}
            >
              All Exams ({marks.length})
            </button>
            {availableTerms.map((term) => {
              const count = marks.filter((m) => (m.exam_term || 'Annual') === term).length;
              return (
                <button
                  type="button"
                  key={term}
                  className={`pill-tab ${termFilter === term ? 'is-active' : ''}`}
                  onClick={() => setTermFilter(term)}
                >
                  {term} ({count})
                </button>
              );
            })}
          </div>

          <div className="row g-4">
            <div className="col-lg-4">
              <div className="card app-card">
                <div className="card-body">
                  <h2 className="section-title">{editingId === null ? 'Add a mark' : 'Edit mark'}</h2>
                  {students.length === 0 && !loading ? (
                    <p className="text-muted-custom mb-0">Add a student before recording marks.</p>
                  ) : (
                    <form onSubmit={saveMark}>
                      <div className="mb-3">
                        <label className="form-label" htmlFor="mark-term">Exam Term</label>
                        <select
                          id="mark-term"
                          className="form-select"
                          value={examTerm}
                          onChange={(event) => setExamTerm(event.target.value)}
                        >
                          {availableTerms.map((term) => (
                            <option key={term} value={term}>{term}</option>
                          ))}
                        </select>
                      </div>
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
                              {student.name} ({student.roll_no || student.class})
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
                          {singleSubjectSuggestions.map((sub) => (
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
                    placeholder="Search by roll no, student, class, or subject..."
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
                        <th>Exam</th>
                        <th>Subject</th>
                        <th>Score</th>
                        <th>Grade</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="6" className="empty-state">Loading marks...</td></tr>
                      ) : filteredMarks.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="empty-state">
                            {marks.length === 0 ? 'No marks recorded yet.' : 'No marks match your filters.'}
                          </td>
                        </tr>
                      ) : filteredMarks.map((mark) => {
                        const gradeInfo = getGradeInfo(mark.marks, school.passMark);
                        return (
                          <tr key={mark.id}>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <Avatar name={mark.student_name} size="sm" />
                                <div>
                                  <strong>{mark.student_name}</strong>
                                  <div className="small text-muted-custom">
                                    {mark.roll_no ? `${mark.roll_no} · ` : ''}{mark.class_name}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td><span className="class-chip">{mark.exam_term || 'Annual'}</span></td>
                            <td className="fw-medium">{mark.subject}</td>
                            <td><span className="score-pill">{mark.marks} / 100</span></td>
                            <td><span className={`grade-pill ${gradeInfo.badgeClass}`}>{gradeInfo.grade}</span></td>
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
        </>
      )}
    </section>
  );
}

export default Marks;
