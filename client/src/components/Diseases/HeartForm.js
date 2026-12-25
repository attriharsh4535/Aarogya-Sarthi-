import React, { useState } from 'react';
import api from '../../utils/api';
import { useToast } from '../Toast/ToastContext';
import ResultCard from './ResultCard';
import './Disease.css';

const INITIAL = {
  age: '', gender: '', chestPainType: '', bloodPressure: '',
  cholesterol: '', fastingBloodSugar: '', restingECG: '',
  maxHeartRate: '', exerciseAngina: '', smokingHistory: '',
};

export default function HeartForm() {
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
      const { data } = await api.post('/diagnose/heart', form);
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
        <span className="disease-emoji">❤️</span>
        <div>
          <h2 className="disease-title">Heart Disease Prediction</h2>
          <p className="disease-desc">Enter clinical parameters for AI-powered cardiac risk assessment</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Age</label>
            <input type="number" name="age" className="form-control" min="1" max="120"
              value={form.age} onChange={handleChange} placeholder="e.g. 52" required />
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
            <label className="form-label">Chest Pain Type</label>
            <select name="chestPainType" className="form-control" value={form.chestPainType} onChange={handleChange} required>
              <option value="">Select type</option>
              <option value="Typical Angina">Typical Angina</option>
              <option value="Atypical Angina">Atypical Angina</option>
              <option value="Non-anginal Pain">Non-anginal Pain</option>
              <option value="Asymptomatic">Asymptomatic</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Resting Blood Pressure (mmHg)</label>
            <input type="number" name="bloodPressure" className="form-control"
              value={form.bloodPressure} onChange={handleChange} placeholder="e.g. 130" required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Serum Cholesterol (mg/dl)</label>
            <input type="number" name="cholesterol" className="form-control"
              value={form.cholesterol} onChange={handleChange} placeholder="e.g. 240" required />
          </div>
          <div className="form-group">
            <label className="form-label">Fasting Blood Sugar &gt; 120 mg/dl</label>
            <select name="fastingBloodSugar" className="form-control" value={form.fastingBloodSugar} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Yes">Yes</option><option value="No">No</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Resting ECG</label>
            <select name="restingECG" className="form-control" value={form.restingECG} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Normal">Normal</option>
              <option value="ST-T Wave Abnormality">ST-T Wave Abnormality</option>
              <option value="Left Ventricular Hypertrophy">Left Ventricular Hypertrophy</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Max Heart Rate Achieved (bpm)</label>
            <input type="number" name="maxHeartRate" className="form-control"
              value={form.maxHeartRate} onChange={handleChange} placeholder="e.g. 150" required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Exercise-Induced Angina</label>
            <select name="exerciseAngina" className="form-control" value={form.exerciseAngina} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Yes">Yes</option><option value="No">No</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Smoking History</label>
            <select name="smokingHistory" className="form-control" value={form.smokingHistory} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Never">Never</option>
              <option value="Former">Former Smoker</option>
              <option value="Current">Current Smoker</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full mt-2" disabled={loading}>
          {loading ? <><span className="btn-spinner" />Predicting with AI...</> : '❤️ Predict Heart Disease Risk'}
        </button>
      </form>
    </div>
  );
}
