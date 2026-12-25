import React, { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import './DoctorDashboard.css';

const TYPE_LABELS = {
  tb: '🫁 TB', pneumonia: '🫀 Pneumonia', malaria: '🔬 Malaria',
  heart: '❤️ Heart', diabetes: '🩸 Diabetes', symptom: '💬 Symptoms',
};

const BAR_COLORS = {
  tb: '#2563EB', pneumonia: '#7C3AED', malaria: '#059669',
  heart: '#DC2626', diabetes: '#D97706', symptom: '#0891B2',
  Low: '#059669', Medium: '#D97706', High: '#DC2626',
};

function RiskBadge({ level }) {
  const cls = { Low: 'badge-low', Medium: 'badge-medium', High: 'badge-high' }[level] || 'badge-blue';
  return <span className={`badge ${cls}`}>{level || '—'}</span>;
}

function BreakdownBar({ label, count, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="break-bar">
      <div className="break-label-row">
        <span className="break-label">{label}</span>
        <span className="break-count">{count} ({pct}%)</span>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%`, background: color || '#2563EB' }} />
      </div>
    </div>
  );
}

// ── Overview Tab ──────────────────────────────────────────────
function OverviewTab() {
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then(({ data }) => setStats(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center mt-3"><div className="spinner" style={{ margin: '0 auto' }} /></div>;
  if (!stats)  return <div className="alert alert-error">Failed to load stats.</div>;

  const totalDiag = stats.diagnoses.total;
  const totalRisk  = Object.values(stats.riskBreakdown).reduce((a, b) => a + b, 0);

  return (
    <>
      {/* Stat boxes */}
      <div className="stats-row">
        <div className="stat-box">
          <div className="stat-icon-wrap si-blue">👥</div>
          <div><div className="stat-val">{stats.users.total}</div><div className="stat-lbl">Total Users</div></div>
        </div>
        <div className="stat-box">
          <div className="stat-icon-wrap si-green">🧑‍⚕️</div>
          <div><div className="stat-val">{stats.users.patients}</div><div className="stat-lbl">Patients</div></div>
        </div>
        <div className="stat-box">
          <div className="stat-icon-wrap si-orange">📊</div>
          <div><div className="stat-val">{stats.diagnoses.total}</div><div className="stat-lbl">Total Diagnoses</div></div>
        </div>
        <div className="stat-box">
          <div className="stat-icon-wrap si-red">🗓️</div>
          <div><div className="stat-val">{stats.diagnoses.last7Days}</div><div className="stat-lbl">Last 7 Days</div></div>
        </div>
      </div>

      {/* Breakdowns */}
      <div className="doc-grid">
        <div className="break-card">
          <h3>📊 Diagnoses by Module</h3>
          {Object.entries(stats.typeBreakdown).map(([type, count]) => (
            <BreakdownBar key={type} label={TYPE_LABELS[type] || type}
              count={count} total={totalDiag} color={BAR_COLORS[type]} />
          ))}
          {Object.keys(stats.typeBreakdown).length === 0 && (
            <p className="text-muted text-sm">No diagnoses yet.</p>
          )}
        </div>
        <div className="break-card">
          <h3>⚠️ Risk Level Distribution</h3>
          {['High', 'Medium', 'Low'].map(level => (
            <BreakdownBar key={level} label={`${level} Risk`}
              count={stats.riskBreakdown[level] || 0}
              total={totalRisk} color={BAR_COLORS[level]} />
          ))}
        </div>
      </div>

      {/* Recent diagnoses */}
      <div className="table-card">
        <div className="table-header"><h3>🕐 Recent Diagnoses</h3></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th><th>Module</th><th>Prediction</th>
                <th>Risk</th><th>Date</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentDiagnoses.map(d => (
                <tr key={d._id}>
                  <td>
                    <div className="patient-name">{d.userId?.name || '—'}</div>
                    <div className="patient-email">{d.userId?.email || ''}</div>
                  </td>
                  <td>{TYPE_LABELS[d.type] || d.type}</td>
                  <td><div className="pred-truncate" title={d.result?.prediction}>{d.result?.prediction}</div></td>
                  <td><RiskBadge level={d.result?.riskLevel} /></td>
                  <td style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                    {new Date(d.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
              {stats.recentDiagnoses.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: '32px' }}>No diagnoses yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

// ── Patients Tab ──────────────────────────────────────────────
function PatientsTab() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [page, setPage]         = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.append('search', search);
      const { data } = await api.get(`/admin/patients?${params}`);
      setPatients(data.data || []);
      setPagination(data.pagination || {});
    } catch {}
    setLoading(false);
  }, [page, search]);

  useEffect(() => { fetchPatients(); }, [fetchPatients]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <div className="table-card">
      <div className="table-header">
        <h3>🧑‍⚕️ All Patients ({pagination.total || 0})</h3>
        <input
          type="search" className="search-input" placeholder="Search name or email…"
          value={search} onChange={handleSearch}
        />
      </div>
      <div className="table-wrap">
        {loading ? (
          <div className="text-center" style={{ padding: 32 }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Patient</th><th>Age</th><th>Gender</th>
                <th>Blood Group</th><th>Diagnoses</th><th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p._id}>
                  <td>
                    <div className="patient-name">{p.name}</div>
                    <div className="patient-email">{p.email}</div>
                  </td>
                  <td>{p.profile?.age || '—'}</td>
                  <td>{p.profile?.gender || '—'}</td>
                  <td>{p.profile?.bloodGroup || '—'}</td>
                  <td>
                    <span className="badge badge-blue">{p.diagnosisCount}</span>
                  </td>
                  <td style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                    {new Date(p.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
              {patients.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No patients found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      {pagination.pages > 1 && (
        <div className="pg-row">
          <button className="pg-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
          {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(p => (
            <button key={p} className={`pg-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button className="pg-btn" onClick={() => setPage(p => p + 1)} disabled={page === pagination.pages}>›</button>
        </div>
      )}
    </div>
  );
}

// ── All Diagnoses Tab ─────────────────────────────────────────
function AllDiagnosesTab() {
  const [data, setData]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [typeFilter, setType]   = useState('all');
  const [riskFilter, setRisk]   = useState('all');
  const [page, setPage]         = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchDiagnoses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (typeFilter !== 'all') params.append('type', typeFilter);
      if (riskFilter !== 'all') params.append('risk', riskFilter);
      const { data: res } = await api.get(`/admin/diagnoses?${params}`);
      setData(res.data || []);
      setPagination(res.pagination || {});
    } catch {}
    setLoading(false);
  }, [page, typeFilter, riskFilter]);

  useEffect(() => { fetchDiagnoses(); }, [fetchDiagnoses]);

  const handleFilter = (setter) => (e) => { setter(e.target.value); setPage(1); };

  return (
    <div className="table-card">
      <div className="table-header">
        <h3>🩺 All Diagnoses ({pagination.total || 0})</h3>
        <div className="table-filters">
          <select className="filter-select" value={typeFilter} onChange={handleFilter(setType)}>
            <option value="all">All Modules</option>
            {['tb','pneumonia','malaria','heart','diabetes','symptom'].map(t => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
          <select className="filter-select" value={riskFilter} onChange={handleFilter(setRisk)}>
            <option value="all">All Risk</option>
            <option value="High">🔴 High</option>
            <option value="Medium">🟡 Medium</option>
            <option value="Low">🟢 Low</option>
          </select>
        </div>
      </div>
      <div className="table-wrap">
        {loading ? (
          <div className="text-center" style={{ padding: 32 }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Patient</th><th>Module</th><th>Prediction</th>
                <th>Risk</th><th>Confidence</th><th>Date</th>
              </tr>
            </thead>
            <tbody>
              {data.map(d => (
                <tr key={d._id}>
                  <td>
                    <div className="patient-name">{d.userId?.name || '—'}</div>
                    <div className="patient-email">{d.userId?.email || ''}</div>
                  </td>
                  <td>{TYPE_LABELS[d.type] || d.type}</td>
                  <td><div className="pred-truncate" title={d.result?.prediction}>{d.result?.prediction}</div></td>
                  <td><RiskBadge level={d.result?.riskLevel} /></td>
                  <td>{d.result?.confidence ? `${d.result.confidence}%` : '—'}</td>
                  <td style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                    {new Date(d.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>No diagnoses found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      {pagination.pages > 1 && (
        <div className="pg-row">
          <button className="pg-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
          {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => i + 1).map(p => (
            <button key={p} className={`pg-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button className="pg-btn" onClick={() => setPage(p => p + 1)} disabled={page === pagination.pages}>›</button>
        </div>
      )}
    </div>
  );
}

// ── Main Doctor Dashboard ─────────────────────────────────────
export default function DoctorDashboard() {
  const [tab, setTab] = useState('overview');

  return (
    <div className="doctor-page">
      <div className="page-title">Doctor Dashboard</div>
      <p className="page-sub">System-wide overview, patient list, and all diagnoses</p>

      <div className="doc-tabs">
        {[
          { key: 'overview',   label: '📊 Overview'   },
          { key: 'patients',   label: '👥 Patients'   },
          { key: 'diagnoses',  label: '🩺 Diagnoses'  },
        ].map(t => (
          <button key={t.key} className={`doc-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview'  && <OverviewTab />}
      {tab === 'patients'  && <PatientsTab />}
      {tab === 'diagnoses' && <AllDiagnosesTab />}
    </div>
  );
}
