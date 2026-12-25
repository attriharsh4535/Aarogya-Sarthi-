import React, { useState } from 'react';
import api from '../../utils/api';
import { useToast } from '../Toast/ToastContext';
import ResultCard from './ResultCard';
import './Disease.css';

export default function SymptomChecker() {
  const toast = useToast();
  const [form, setForm]           = useState({ symptoms: '', age: '', gender: '', medicalHistory: '' });
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [diagnosis, setDiagnosis] = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.symptoms.trim()) return setError('Please describe your symptoms.');
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/diagnose/symptoms', form);
      setDiagnosis(data.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Analysis failed. Please try again.';
      setError(msg);
      toast.error('Analysis failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const EXAMPLES = [
    'Fever with chills, fatigue, and headache for 3 days',
    'Chest pain radiating to left arm, shortness of breath',
    'Persistent dry cough, loss of taste and smell',
    'Severe abdominal pain, nausea, and vomiting',
  ];

  if (diagnosis) return <ResultCard diagnosis={diagnosis} onNewDiagnosis={() => { setDiagnosis(null); setForm({ symptoms: '', age: '', gender: '', medicalHistory: '' }); }} />;

  return (
    <div className="disease-form">
      <div className="disease-form-header">
        <span className="disease-emoji">💬</span>
        <div>
          <h2 className="disease-title">Symptom Checker</h2>
          <p className="disease-desc">Describe your symptoms in natural language for AI-powered differential diagnosis</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Example chips */}
      <div className="symptom-examples">
        <div className="examples-label">Try an example:</div>
        <div className="examples-chips">
          {EXAMPLES.map((ex, i) => (
            <button
              key={i} type="button" className="example-chip"
              onClick={() => setForm(f => ({ ...f, symptoms: ex }))}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Describe your symptoms *</label>
          <textarea
            name="symptoms" className="form-control symptom-textarea"
            value={form.symptoms} onChange={handleChange}
            placeholder="e.g. I have had fever of 102°F for 3 days, with headache, body ache, and loss of appetite..."
            rows={5} required
          />
          <div className="char-count">{form.symptoms.length} characters</div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Age (optional)</label>
            <input type="number" name="age" className="form-control" min="1" max="120"
              value={form.age} onChange={handleChange} placeholder="e.g. 32" />
          </div>
          <div className="form-group">
            <label className="form-label">Gender (optional)</label>
            <select name="gender" className="form-control" value={form.gender} onChange={handleChange}>
              <option value="">Prefer not to say</option>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Medical History (optional)</label>
          <input type="text" name="medicalHistory" className="form-control"
            value={form.medicalHistory} onChange={handleChange}
            placeholder="e.g. Diabetes, hypertension, recent travel..." />
        </div>

        <button type="submit" className="btn btn-primary btn-full mt-2" disabled={loading || !form.symptoms.trim()}>
          {loading ? <><span className="btn-spinner" />Analysing symptoms...</> : '💬 Analyse Symptoms'}
        </button>
      </form>
    </div>
  );
}
