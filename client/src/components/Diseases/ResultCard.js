import React from 'react';
import { SERVER_ROOT } from '../../utils/api';
import './ResultCard.css';

const RISK_CONFIG = {
  Low:    { color: '#059669', bg: '#D1FAE5', label: 'Low Risk'    },
  Medium: { color: '#D97706', bg: '#FEF3C7', label: 'Medium Risk' },
  High:   { color: '#DC2626', bg: '#FEE2E2', label: 'High Risk'   },
};

const URGENCY_CONFIG = {
  'Self-care':    { color: '#059669', bg: '#D1FAE5', icon: '✅' },
  'See a Doctor': { color: '#D97706', bg: '#FEF3C7', icon: '⚠️' },
  'Emergency':    { color: '#DC2626', bg: '#FEE2E2', icon: '🚨' },
};

export default function ResultCard({ diagnosis, onNewDiagnosis }) {
  if (!diagnosis) return null;
  const r = diagnosis.result;
  const risk    = RISK_CONFIG[r.riskLevel]  || RISK_CONFIG.Medium;
  const urgency = r.urgency ? URGENCY_CONFIG[r.urgency] : null;

  // Confidence ring
  const conf    = Math.min(100, Math.max(0, r.confidence || 0));
  const radius  = 44;
  const circ    = 2 * Math.PI * radius;
  const offset  = circ - (conf / 100) * circ;

  const token = localStorage.getItem('mediai_token');
  const reportUrl = `${SERVER_ROOT}/api/report/${diagnosis._id}?token=${token}`;

  return (
    <div className="result-card">
      {/* Header */}
      <div className="result-header" style={{ borderBottomColor: risk.color }}>
        <div className="result-header-left">
          <div className="result-title">AI Diagnosis Result</div>
          <div className="result-prediction">{r.prediction}</div>
          {urgency && (
            <div className="urgency-badge" style={{ background: urgency.bg, color: urgency.color }}>
              {urgency.icon} {r.urgency}
            </div>
          )}
        </div>

        {/* Confidence ring */}
        <div className="conf-ring-wrap">
          <svg width="110" height="110" viewBox="0 0 110 110">
            <circle cx="55" cy="55" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="10"/>
            <circle
              cx="55" cy="55" r={radius} fill="none"
              stroke={risk.color} strokeWidth="10"
              strokeDasharray={circ} strokeDashoffset={offset}
              strokeLinecap="round"
              transform="rotate(-90 55 55)"
            />
            <text x="55" y="50" textAnchor="middle" fontSize="18" fontWeight="800" fill={risk.color}>{conf}%</text>
            <text x="55" y="68" textAnchor="middle" fontSize="10" fill="#6B7280">confidence</text>
          </svg>
          <div className="risk-label" style={{ background: risk.bg, color: risk.color }}>
            {risk.label}
          </div>
        </div>
      </div>

      {/* Details */}
      {r.details && (
        <div className="result-section">
          <div className="result-section-title">📋 Clinical Assessment</div>
          <p className="result-details">{r.details}</p>
        </div>
      )}

      {/* Conditions */}
      {r.conditions?.length > 0 && (
        <div className="result-section">
          <div className="result-section-title">🔍 Possible Conditions</div>
          <ul className="result-list">
            {r.conditions.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </div>
      )}

      {/* Recommendations */}
      {r.recommendations?.length > 0 && (
        <div className="result-section">
          <div className="result-section-title">✅ Recommendations</div>
          <ul className="result-list recommendations">
            {r.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
          </ul>
        </div>
      )}

      {/* Lifestyle */}
      {r.lifestyle?.length > 0 && (
        <div className="result-section">
          <div className="result-section-title">💪 Lifestyle Advice</div>
          <ul className="result-list lifestyle">
            {r.lifestyle.map((l, i) => <li key={i}>{l}</li>)}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="result-actions">
        <a href={reportUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
          📄 Download PDF Report
        </a>
        <button className="btn btn-outline" onClick={onNewDiagnosis}>
          🔄 New Diagnosis
        </button>
      </div>

      <div className="result-disclaimer">
        ⚠️ This is an AI-assisted screening tool. Always consult a qualified medical professional for diagnosis and treatment.
      </div>
    </div>
  );
}
