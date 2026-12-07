import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

function Reports() {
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

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Class performance</p>
          <h1>Reports</h1>
          <p className="text-muted">Review marks and average scores by student.</p>
        </div>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading ? (
        <div className="card app-card empty-state">Loading reports...</div>
      ) : students.length === 0 ? (
        <div className="card app-card empty-state">No students available. Add students to get started.</div>
      ) : (
        <div className="row g-4">
          {students.map((student) => {
            const studentMarks = marks.filter((mark) => Number(mark.student_id) === Number(student.id));
            const average = studentMarks.length
              ? (studentMarks.reduce((total, mark) => total + Number(mark.marks), 0) / studentMarks.length).toFixed(1)
              : null;
            return (
              <div className="col-md-6" key={student.id}>
                <article className="card app-card h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div>
                        <h2 className="section-title mb-1">{student.name}</h2>
                        <span className="text-muted">{student.class}</span>
                      </div>
                      <div className="average-score">
                        <strong>{average === null ? '-' : average}</strong>
                        <span>Average</span>
                      </div>
                    </div>
                    {studentMarks.length === 0 ? (
                      <p className="text-muted mb-0">No marks recorded.</p>
                    ) : (
                      <div className="list-group list-group-flush">
                        {studentMarks.map((mark) => (
                          <div className="list-group-item px-0 d-flex justify-content-between" key={mark.id}>
                            <span>{mark.subject}</span>
                            <strong>{mark.marks} / 100</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Reports;
