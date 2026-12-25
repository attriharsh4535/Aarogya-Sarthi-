import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { SERVER_ROOT } from '../utils/api';
import './Dashboard.css';

const MODULES = [
  { type: 'tb',        emoji: '🫁', name: 'TB Detection',        desc: 'Chest X-ray tuberculosis screening' },
  { type: 'pneumonia', emoji: '🫀', name: 'Pneumonia Detection',  desc: 'Chest X-ray pneumonia analysis'     },
  { type: 'malaria',   emoji: '🔬', name: 'Malaria Detection',    desc: 'Blood smear cell classification'    },
  { type: 'heart',     emoji: '❤️',  name: 'Heart Disease',        desc: 'Cardiac risk prediction via AI'     },
  { type: 'diabetes',  emoji: '🩸', name: 'Diabetes Prediction',  desc: 'Blood glucose risk assessment'      },
  { type: 'symptom',   emoji: '💬', name: 'Symptom Checker',      desc: 'Describe symptoms, get AI analysis' },
];

const TYPE_LABELS = {
  tb: 'TB Detection', pneumonia: 'Pneumonia', malaria: 'Malaria',
  heart: 'Heart Disease', diabetes: 'Diabetes', symptom: 'Symptoms',
};

function riskBadge(level) {
  const cls = { Low: 'badge-low', Medium: 'badge-medium', High: 'badge-high' }[level] || 'badge-blue';
  return <span className={`badge ${cls}`}>{level}</span>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats]     = useState({ total: 0, thisMonth: 0, highRisk: 0 });
  const [recent, setRecent]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await api.get('/history?limit=3');
        setRecent(data.data || []);
        setStats({
          total:     data.pagination?.total || 0,
          thisMonth: (data.data || []).length,
          highRisk:  (data.data || []).filter(d => d.result?.riskLevel === 'High').length,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p>Select a module to start an AI-assisted diagnosis</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">📊</div>
          <div><div className="stat-value">{stats.total}</div><div className="stat-label">Total Diagnoses</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div><div className="stat-value">{stats.thisMonth}</div><div className="stat-label">Recent Results</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">⚠️</div>
          <div><div className="stat-value">{stats.highRisk}</div><div className="stat-label">High Risk Flags</div></div>
        </div>
      </div>

      {/* Modules */}
      <div className="section-title">Diagnosis Modules</div>
      <div className="modules-grid">
        {MODULES.map(m => (
          <div
            key={m.type}
            className="module-card"
            onClick={() => navigate(`/diagnose?type=${m.type}`)}
          >
            <span className="module-emoji">{m.emoji}</span>
            <div className="module-name">{m.name}</div>
            <div className="module-desc">{m.desc}</div>
          </div>
        ))}
      </div>

      {/* Recent */}
      <div className="section-title">Recent Diagnoses</div>
      {loading ? (
        <div className="text-center mt-2"><div className="spinner" style={{margin:'0 auto'}} /></div>
      ) : recent.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🩺</div>
          <p>No diagnoses yet. Start your first analysis above.</p>
          <button className="btn btn-primary" onClick={() => navigate('/diagnose')}>Start Diagnosis</button>
        </div>
      ) : (
        <div className="recent-grid">
          {recent.map(d => (
            <div key={d._id} className="recent-card">
              <div className="recent-card-header">
                <span className="recent-type">{TYPE_LABELS[d.type]}</span>
                <span className="recent-date">{new Date(d.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="recent-prediction">{d.result?.prediction}</div>
              <div className="recent-footer">
                {riskBadge(d.result?.riskLevel)}
                <a
                  href={`${SERVER_ROOT}/api/report/${d._id}?token=${localStorage.getItem('mediai_token')}`}
                  className="btn btn-outline btn-sm"
                  target="_blank" rel="noreferrer"
                >
                  PDF
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
