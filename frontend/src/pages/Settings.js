import React, { useState } from 'react';
import { GradCapIcon } from '../components/Icons';
import { useToast } from '../components/ToastContext';
import { DEFAULT_SCHOOL_CONFIG, getSchoolConfig, saveSchoolConfig } from '../utils/schoolConfig';

function Settings() {
  const [config, setConfig] = useState(() => getSchoolConfig());
  const { showToast } = useToast();

  const updateField = (field) => (event) => {
    setConfig((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSave = (event) => {
    event.preventDefault();
    const saved = saveSchoolConfig(config);
    setConfig(saved);
    showToast('School settings saved! Marksheets & sidebar updated.');
  };

  const handleReset = () => {
    const reset = saveSchoolConfig(DEFAULT_SCHOOL_CONFIG);
    setConfig(reset);
    showToast('School settings reset to defaults.');
  };

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">School profile</p>
          <h1>School Settings</h1>
          <p className="text-muted-custom">
            Customize your school branding, academic year, principal name, and pass mark for all marksheets.
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card app-card">
            <div className="card-body">
              <h2 className="section-title">School Details</h2>
              <form onSubmit={handleSave}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="school-name">School Name</label>
                  <input
                    id="school-name"
                    className="form-control"
                    maxLength="80"
                    required
                    value={config.schoolName}
                    onChange={updateField('schoolName')}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="school-tagline">Tagline / Motto</label>
                  <input
                    id="school-tagline"
                    className="form-control"
                    maxLength="100"
                    value={config.tagline}
                    onChange={updateField('tagline')}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="school-address">Address / City</label>
                  <input
                    id="school-address"
                    className="form-control"
                    maxLength="120"
                    value={config.address}
                    onChange={updateField('address')}
                  />
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="academic-year">Academic Year</label>
                    <input
                      id="academic-year"
                      className="form-control"
                      maxLength="20"
                      placeholder="2026–2027"
                      required
                      value={config.academicYear}
                      onChange={updateField('academicYear')}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="pass-mark">Pass Mark (out of 100)</label>
                    <input
                      id="pass-mark"
                      className="form-control"
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={config.passMark}
                      onChange={updateField('passMark')}
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="form-label" htmlFor="principal-name">Principal Name</label>
                  <input
                    id="principal-name"
                    className="form-control"
                    maxLength="60"
                    value={config.principalName}
                    onChange={updateField('principalName')}
                  />
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <button className="btn btn-primary" type="submit">Save Settings</button>
                  <button className="btn btn-outline-secondary" type="button" onClick={handleReset}>
                    Reset Default
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card app-card h-100">
            <div className="card-body">
              <h2 className="section-title">Live Marksheet Header Preview</h2>
              <div className="marksheet-preview-box">
                <div className="marksheet-official-header mb-3">
                  <div className="d-flex align-items-center gap-3">
                    <span className="brand-badge">
                      <GradCapIcon width={20} height={20} />
                    </span>
                    <div>
                      <div className="marksheet-kicker">OFFICIAL ACADEMIC STATEMENT</div>
                      <h3 className="mb-0">{config.schoolName || 'School Name'}</h3>
                      {config.tagline && <div className="small text-muted-custom">{config.tagline}</div>}
                    </div>
                  </div>
                  <div className="text-end small text-muted-custom">
                    <div>{config.address}</div>
                    <div>Year: <strong>{config.academicYear}</strong></div>
                    <div>Pass Mark: <strong>{config.passMark} / 100</strong></div>
                  </div>
                </div>

                <div className="marksheet-signatures mt-4">
                  <div>
                    <div className="sig-line" />
                    <span>Class Teacher</span>
                  </div>
                  <div>
                    <div className="sig-line" />
                    <span>{config.principalName || 'Principal'}</span>
                  </div>
                </div>
              </div>
              <p className="small text-muted-custom mt-3 mb-0">
                Changes saved here automatically apply to the Sidebar, Dashboard pass/fail calculations, Grades, and every printed Marksheet.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Settings;
