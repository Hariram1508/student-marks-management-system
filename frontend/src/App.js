import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Marks from './pages/Marks';
import Reports from './pages/Reports';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app-shell">
        <nav className="navbar navbar-expand navbar-dark app-navbar no-print">
          <div className="container">
            <Link className="navbar-brand fw-semibold" to="/">Student Marks</Link>
            <div className="navbar-nav ms-auto">
              <NavLink className="nav-link" to="/" end>Dashboard</NavLink>
              <NavLink className="nav-link" to="/students">Students</NavLink>
              <NavLink className="nav-link" to="/marks">Marks</NavLink>
              <NavLink className="nav-link" to="/reports">Reports</NavLink>
            </div>
          </div>
        </nav>
        <main className="container app-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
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
