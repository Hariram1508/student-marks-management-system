import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Students from './pages/Students';
import Marks from './pages/Marks';
import Reports from './pages/Reports';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app-shell">
        <nav className="navbar navbar-expand navbar-dark app-navbar">
          <div className="container">
            <Link className="navbar-brand fw-semibold" to="/">Student Marks</Link>
            <div className="navbar-nav ms-auto">
              <Link className="nav-link" to="/students">Students</Link>
              <Link className="nav-link" to="/marks">Marks</Link>
              <Link className="nav-link" to="/reports">Reports</Link>
            </div>
          </div>
        </nav>
        <main className="container app-content">
          <Routes>
            <Route path="/" element={
              <section className="welcome-card">
                <p className="eyebrow">Student records, made simple</p>
                <h1>Welcome to Student Marks</h1>
                <p className="lead">Manage your students, record subject scores, and review performance in one place.</p>
                <div className="d-flex flex-wrap gap-2 mt-4">
                  <Link className="btn btn-primary" to="/students">Manage students</Link>
                  <Link className="btn btn-outline-primary" to="/marks">Record marks</Link>
                  <Link className="btn btn-outline-secondary" to="/reports">View reports</Link>
                </div>
              </section>
            } />
            <Route path="/students" element={<Students />} />
            <Route path="/marks" element={<Marks />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="*" element={<div className="card app-card empty-state">Page not found.</div>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
