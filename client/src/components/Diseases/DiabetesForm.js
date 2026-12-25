import React, { useState } from 'react';
import api from '../../utils/api';
import { useToast } from '../Toast/ToastContext';
import ResultCard from './ResultCard';
import './Disease.css';

const INITIAL = {
  age: '', gender: '', glucoseConcentration: '', bloodPressure: '',
  skinThickness: '', insulin: '', bmi: '', familyHistory: '',
};

export default function DiabetesForm() {
  const toast = useToast();
  const [form, setForm]           = useState(INITIAL);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [diagnosis, setDiagnosis] = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/diagnose/diabetes', form);
      setDiagnosis(data.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Prediction failed. Please try again.';
      setError(msg);
      toast.error('Diagnosis failed', msg);
    } finally {
      setLoading(false);
    }
  };

  if (diagnosis) return <ResultCard diagnosis={diagnosis} onNewDiagnosis={() => { setDiagnosis(null); setForm(INITIAL); }} />;

  return (
    <div className="disease-form">
      <div className="disease-form-header">
        <span className="disease-emoji">🩸</span>
        <div>
          <h2 className="disease-title">Diabetes Risk Prediction</h2>
          <p className="disease-desc">Enter blood test values for AI-powered diabetes risk assessment</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Age</label>
            <input type="number" name="age" className="form-control" min="1" max="120"
              value={form.age} onChange={handleChange} placeholder="e.g. 45" required />
          </div>
          <div className="form-group">
            <label className="form-label">Gender</label>
            <select name="gender" className="form-control" value={form.gender} onChange={handleChange} required>
              <option value="">Select</option>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Plasma Glucose Concentration (mg/dl)</label>
            <input type="number" name="glucoseConcentration" className="form-control"
              value={form.glucoseConcentration} onChange={handleChange} placeholder="e.g. 148" required />
          </div>
          <div className="form-group">
            <label className="form-label">Diastolic Blood Pressure (mmHg)</label>
            <input type="number" name="bloodPressure" className="form-control"
              value={form.bloodPressure} onChange={handleChange} placeholder="e.g. 72" required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Skin Thickness (mm)</label>
            <input type="number" name="skinThickness" className="form-control"
              value={form.skinThickness} onChange={handleChange} placeholder="e.g. 35" />
          </div>
          <div className="form-group">
            <label className="form-label">2-Hour Serum Insulin (μU/ml)</label>
            <input type="number" name="insulin" className="form-control"
              value={form.insulin} onChange={handleChange} placeholder="e.g. 0" />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">BMI</label>
            <input type="number" name="bmi" className="form-control" step="0.1"
              value={form.bmi} onChange={handleChange} placeholder="e.g. 33.6" required />
          </div>
          <div className="form-group">
            <label className="form-label">Family History of Diabetes</label>
            <select name="familyHistory" className="form-control" value={form.familyHistory} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Yes">Yes</option><option value="No">No</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full mt-2" disabled={loading}>
          {loading ? <><span className="btn-spinner" />Predicting with AI...</> : '🩸 Predict Diabetes Risk'}
        </button>
      </form>
    </div>
  );
}
