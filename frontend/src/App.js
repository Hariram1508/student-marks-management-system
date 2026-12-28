import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext';
import { getSchoolConfig } from './utils/schoolConfig';
import {
  BookIcon,
  CalendarIcon,
  CloseIcon,
  DashboardIcon,
  GradCapIcon,
  MenuIcon,
  MoonIcon,
  ReportIcon,
  SettingsIcon,
  SunIcon,
  UsersIcon,
} from './components/Icons';
import './App.css';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Students = lazy(() => import('./pages/Students'));
const Marks = lazy(() => import('./pages/Marks'));
const Attendance = lazy(() => import('./pages/Attendance'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/students': 'Students',
  '/marks': 'Marks',
  '/attendance': 'Attendance',
  '/reports': 'Reports',
  '/settings': 'School Settings',
};

function PageLoader() {
  return <div className="card app-card empty-state">Loading page...</div>;
}

function AppLayout({ theme, toggleTheme }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [schoolConfig, setSchoolConfig] = useState(() => getSchoolConfig());
  const location = useLocation();
  const currentTitle = PAGE_TITLES[location.pathname] || 'Student Marks';

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleUpdate = () => setSchoolConfig(getSchoolConfig());
    window.addEventListener('smms-school-config-updated', handleUpdate);
    return () => window.removeEventListener('smms-school-config-updated', handleUpdate);
  }, []);

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay no-print"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`app-sidebar no-print ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-badge">
            <GradCapIcon width={20} height={20} />
          </span>
          <div className="min-w-0">
            <div className="brand-name text-truncate" title={schoolConfig.schoolName}>
              {schoolConfig.schoolName}
            </div>
            <div className="brand-sub">AY {schoolConfig.academicYear}</div>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close-btn ms-auto"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="nav-section-label">Overview</div>
          <NavLink className="sidebar-link" to="/" end>
            <DashboardIcon />
            <span>Dashboard</span>
          </NavLink>

          <div className="nav-section-label">School Management</div>
          <NavLink className="sidebar-link" to="/students">
            <UsersIcon />
            <span>Students</span>
          </NavLink>
          <NavLink className="sidebar-link" to="/marks">
            <BookIcon />
            <span>Marks & Exams</span>
          </NavLink>
          <NavLink className="sidebar-link" to="/attendance">
            <CalendarIcon />
            <span>Attendance</span>
          </NavLink>
          <NavLink className="sidebar-link" to="/reports">
            <ReportIcon />
            <span>Reports & Cards</span>
          </NavLink>

          <div className="nav-section-label">Administration</div>
          <NavLink className="sidebar-link" to="/settings">
            <SettingsIcon />
            <span>School Settings</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <SunIcon width={17} height={17} /> : <MoonIcon width={17} height={17} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </aside>

      <div className="app-main-area">
        <header className="app-topbar no-print">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="icon-btn menu-btn"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <MenuIcon width={20} height={20} />
            </button>
            <div>
              <div className="topbar-title">{currentTitle}</div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span className="class-chip d-none d-sm-inline-block">
              AY {schoolConfig.academicYear}
            </span>
            <button
              type="button"
              className="icon-btn topbar-theme-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
            </button>
          </div>
        </header>

        <main className="app-content">
          <div className="container-fluid px-0">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/students" element={<Students />} />
                <Route path="/marks" element={<Marks />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<div className="card app-card empty-state">Page not found.</div>} />
              </Routes>
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem('smms-theme') || 'light';
    } catch (_) {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('smms-theme', theme);
    } catch (_) {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ToastProvider>
      <Router>
        <AppLayout theme={theme} toggleTheme={toggleTheme} />
      </Router>
    </ToastProvider>
  );
}

export default App;
