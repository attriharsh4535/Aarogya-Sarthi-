import React, { useState, useRef } from 'react';
import api from '../../utils/api';
import { useToast } from '../Toast/ToastContext';
import ResultCard from './ResultCard';
import './Disease.css';

const DISEASE_CONFIG = {
  tb:        { title: 'TB Detection',       emoji: '🫁', desc: 'Upload a chest X-ray image for tuberculosis screening', endpoint: '/diagnose/tb'        },
  pneumonia: { title: 'Pneumonia Detection', emoji: '🫀', desc: 'Upload a chest X-ray image for pneumonia analysis',    endpoint: '/diagnose/pneumonia' },
  malaria:   { title: 'Malaria Detection',   emoji: '🔬', desc: 'Upload a blood smear image for malaria detection',    endpoint: '/diagnose/malaria'   },
};

export default function ImageUpload({ type }) {
  const config = DISEASE_CONFIG[type] || DISEASE_CONFIG.tb;
  const toast = useToast();
  const fileRef  = useRef();
  const [file, setFile]           = useState(null);
  const [preview, setPreview]     = useState(null);
  const [dragging, setDragging]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [diagnosis, setDiagnosis] = useState(null);

  const handleFile = (f) => {
    setError('');
    if (!f) return;
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(f.type)) {
      return setError('Only JPEG and PNG images are allowed.');
    }
    if (f.size > 5 * 1024 * 1024) {
      return setError('Image must be smaller than 5 MB.');
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setDiagnosis(null);
  };

  const onDrop = (e) => {
    e.preventDefault(); setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!file) return setError('Please select an image first.');
    setLoading(true); setError('');
    try {
      const form = new FormData();
      form.append('image', file);
      const { data } = await api.post(config.endpoint, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDiagnosis(data.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Analysis failed. Please try again.';
      setError(msg);
      toast.error('Analysis failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null); setPreview(null); setDiagnosis(null); setError('');
  };

  if (diagnosis) return <ResultCard diagnosis={diagnosis} onNewDiagnosis={reset} />;

  return (
    <div className="disease-form">
      <div className="disease-form-header">
        <span className="disease-emoji">{config.emoji}</span>
        <div>
          <h2 className="disease-title">{config.title}</h2>
          <p className="disease-desc">{config.desc}</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Drop zone */}
      <div
        className={`drop-zone ${dragging ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
        onClick={() => !preview && fileRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {preview ? (
          <div className="preview-wrap">
            <img src={preview} alt="Preview" className="preview-img" />
            <button className="remove-img" onClick={(e) => { e.stopPropagation(); reset(); }}>✕ Remove</button>
          </div>
        ) : (
          <div className="drop-zone-inner">
            <div className="drop-icon">📤</div>
            <p className="drop-text">Drag & drop your image here</p>
            <p className="drop-sub">or click to browse files</p>
            <p className="drop-hint">JPEG / PNG · Max 5 MB</p>
          </div>
        )}
      </div>

      <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png" style={{ display: 'none' }}
        onChange={(e) => handleFile(e.target.files[0])} />

      {file && (
        <div className="file-info">
          📎 {file.name} · {(file.size / 1024).toFixed(0)} KB
        </div>
      )}

      <button
        className="btn btn-primary btn-full mt-2"
        onClick={handleSubmit}
        disabled={loading || !file}
      >
        {loading
          ? <><span className="btn-spinner" />Analysing with AI...</>
          : `🔍 Analyse Image`
        }
      </button>
    </div>
  );
}
