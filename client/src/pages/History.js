import React, { useState, useEffect, useCallback } from 'react';
import api, { SERVER_ROOT } from '../utils/api';
import { useToast } from '../components/Toast/ToastContext';
import './History.css';

const FILTERS = [
  { label: 'All',          value: 'all'      },
  { label: '🫁 TB',        value: 'tb'       },
  { label: '🫀 Pneumonia',  value: 'pneumonia'},
  { label: '🔬 Malaria',    value: 'malaria'  },
  { label: '❤️ Heart',      value: 'heart'    },
  { label: '🩸 Diabetes',   value: 'diabetes' },
  { label: '💬 Symptoms',   value: 'symptom'  },
];

const TYPE_LABELS = {
  tb: '🫁 TB', pneumonia: '🫀 Pneumonia', malaria: '🔬 Malaria',
  heart: '❤️ Heart', diabetes: '🩸 Diabetes', symptom: '💬 Symptoms',
};

function RiskBadge({ level }) {
  const cls = { Low: 'badge-low', Medium: 'badge-medium', High: 'badge-high' }[level] || 'badge-blue';
  return <span className={`badge ${cls}`}>{level || 'N/A'}</span>;
}

export default function History() {
  const toast = useToast();
  const [data, setData]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('all');
  const [page, setPage]         = useState(1);
  const [pagination, setPagination] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [exporting, setExporting] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (filter !== 'all') params.append('type', filter);
      const { data: res } = await api.get(`/history?${params}`);
      setData(res.data || []);
      setPagination(res.pagination || {});
    } catch {
      toast.error('Failed to load history', 'Please refresh the page.');
    } finally { setLoading(false); }
  }, [filter, page, toast]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const handleFilterChange = (val) => { setFilter(val); setPage(1); };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this diagnosis record? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/history/${id}`);
      toast.success('Deleted', 'Diagnosis record removed.');
      fetchHistory();
    } catch {
      toast.error('Delete failed', 'Please try again.');
    } finally { setDeleting(null); }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('type', filter);
      const res = await api.get(`/history/export/csv?${params}`, { responseType: 'blob' });
      const url  = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `mediai-history-${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Exported', 'CSV file downloaded successfully.');
    } catch {
      toast.error('Export failed', 'Please try again.');
    } finally { setExporting(false); }
  };

  const totalPages = pagination.pages || 1;

  return (
    <div className="history-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
        <div>
          <div className="page-title">Diagnosis History</div>
          <p className="page-sub">View, filter and export all your past diagnoses</p>
        </div>
        <button
          className="btn btn-outline btn-sm"
          onClick={handleExportCSV}
          disabled={exporting || data.length === 0}
          style={{ marginTop: 4 }}
        >
          {exporting ? <><span className="btn-spinner" />Exporting...</> : '📥 Export CSV'}
        </button>
      </div>

      {/* Filters */}
      <div className="history-filters">
        {FILTERS.map(f => (
          <button key={f.value}
            className={`filter-btn ${filter === f.value ? 'active' : ''}`}
            onClick={() => handleFilterChange(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center mt-3"><div className="spinner" style={{ margin: '0 auto' }} /></div>
      ) : data.length === 0 ? (
        <div style={{ background: 'white', borderRadius: 'var(--radius)', padding: 48, textAlign: 'center', border: '1px dashed var(--border)' }}>
          <div style={{ fontSize: '2rem', marginBottom: 12 }}>🩺</div>
          <p style={{ color: 'var(--muted)' }}>No diagnoses found for this filter.</p>
        </div>
      ) : (
        <div className="history-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th><th>Prediction</th><th>Risk</th>
                <th>Confidence</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map(d => (
                <tr key={d._id}>
                  <td><span className="type-tag">{TYPE_LABELS[d.type] || d.type}</span></td>
                  <td><div className="pred-text" title={d.result?.prediction}>{d.result?.prediction || '—'}</div></td>
                  <td><RiskBadge level={d.result?.riskLevel} /></td>
                  <td>{d.result?.confidence ? `${d.result.confidence}%` : '—'}</td>
                  <td style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
                    {new Date(d.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td>
                    <div className="action-btns">
                      <a href={`${SERVER_ROOT}/api/report/${d._id}?token=${localStorage.getItem('mediai_token')}`}
                        className="btn btn-outline btn-sm" target="_blank" rel="noreferrer">PDF</a>
                      <button className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(d._id)}
                        disabled={deleting === d._id}>
                        {deleting === d._id ? '...' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(p => (
            <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button className="page-btn" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>›</button>
          <span className="page-info">Page {page} of {totalPages} · {pagination.total} total</span>
        </div>
      )}
    </div>
  );
}
