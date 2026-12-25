import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast/ToastContext';
import api from '../utils/api';
import './Profile.css';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm]       = useState({ name: '', profile: {} });
  const [bmiData, setBmiData] = useState({ bmi: null, category: null });
  const [saving, setSaving]   = useState(false);

  // Password change state
  const [pwForm, setPwForm]     = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('info');

  useEffect(() => {
    api.get('/user/profile').then(({ data }) => {
      const u = data.user;
      setForm({ name: u.name || '', profile: u.profile || {} });
      setBmiData({ bmi: u.bmi, category: u.bmiCategory });
    }).catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name') setForm(f => ({ ...f, name: value }));
    else setForm(f => ({ ...f, profile: { ...f.profile, [name]: value } }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/user/profile', form);
      updateUser(data.user);
      setBmiData({ bmi: data.user.bmi, category: data.user.bmiCategory });
      toast.success('Profile updated', 'Your information has been saved.');
    } catch (err) {
      toast.error('Update failed', err.response?.data?.message || 'Please try again.');
    } finally { setSaving(false); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return toast.error('Passwords do not match', 'New password and confirmation must be identical.');
    }
    if (pwForm.newPassword.length < 6) {
      return toast.error('Password too short', 'New password must be at least 6 characters.');
    }
    setPwSaving(true);
    try {
      await api.put('/user/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword:     pwForm.newPassword,
      });
      toast.success('Password changed', 'Your password has been updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error('Password change failed', err.response?.data?.message || 'Please try again.');
    } finally { setPwSaving(false); }
  };

  const bmiPos = bmiData.bmi ? Math.min(95, Math.max(5, ((bmiData.bmi - 10) / 35) * 100)) : null;
  const categoryClass = {
    Normal: 'bmi-normal', Underweight: 'bmi-underweight',
    Overweight: 'bmi-overweight', Obese: 'bmi-obese',
  }[bmiData.category] || '';

  return (
    <div className="profile-page">
      <div className="page-title">My Profile</div>
      <p className="page-sub">Manage your account information and security settings</p>

      <div className="profile-grid">
        {/* Left panel */}
        <div>
          <div className="profile-avatar-card">
            <div className="profile-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="profile-name">{user?.name}</div>
            <div className="profile-email">{user?.email}</div>
            <span className="badge badge-blue profile-role">{user?.role}</span>
            <div className="profile-joined">
              Member since {new Date(user?.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </div>
          </div>

          {bmiData.bmi && (
            <div className="bmi-card">
              <div className="bmi-label">Body Mass Index</div>
              <div className="bmi-value">{bmiData.bmi}</div>
              <div className={`bmi-category ${categoryClass}`}>{bmiData.category}</div>
              <div className="bmi-scale mt-2">
                <div className="bmi-bar">
                  <div className="bmi-indicator" style={{ left: `${bmiPos}%` }} />
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.68rem', color:'var(--muted)', marginTop:6 }}>
                  <span>Under</span><span>Normal</span><span>Over</span><span>Obese</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right panel with tabs */}
        <div className="profile-form-card">
          {/* Tab nav */}
          <div className="profile-tabs">
            <button className={`profile-tab ${activeTab === 'info' ? 'active' : ''}`} onClick={() => setActiveTab('info')}>
              👤 Personal Info
            </button>
            <button className={`profile-tab ${activeTab === 'security' ? 'active' : ''}`} onClick={() => setActiveTab('security')}>
              🔒 Security
            </button>
          </div>

          {/* Personal Info tab */}
          {activeTab === 'info' && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" name="name" className="form-control" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-section-title">Health Information</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Age</label>
                  <input type="number" name="age" className="form-control" min="1" max="120"
                    value={form.profile.age || ''} onChange={handleChange} placeholder="Years" />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select name="gender" className="form-control" value={form.profile.gender || ''} onChange={handleChange}>
                    <option value="">Select</option>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input type="number" name="weight" className="form-control" min="1"
                    value={form.profile.weight || ''} onChange={handleChange} placeholder="e.g. 70" />
                </div>
                <div className="form-group">
                  <label className="form-label">Height (cm)</label>
                  <input type="number" name="height" className="form-control" min="1"
                    value={form.profile.height || ''} onChange={handleChange} placeholder="e.g. 175" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <select name="bloodGroup" className="form-control" value={form.profile.bloodGroup || ''} onChange={handleChange}>
                    <option value="">Select</option>
                    {['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="tel" name="phone" className="form-control"
                    value={form.profile.phone || ''} onChange={handleChange} placeholder="+91 9876543210" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input type="text" name="address" className="form-control"
                  value={form.profile.address || ''} onChange={handleChange} placeholder="City / Address" />
              </div>
              <button type="submit" className="btn btn-primary mt-2" disabled={saving}>
                {saving ? <><span className="btn-spinner" />Saving...</> : '💾 Save Changes'}
              </button>
            </form>
          )}

          {/* Security tab */}
          {activeTab === 'security' && (
            <form onSubmit={handlePasswordChange}>
              <p className="text-muted text-sm mb-2" style={{ marginBottom: 20 }}>
                Choose a strong password with at least 6 characters.
              </p>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input type="password" name="currentPassword" className="form-control"
                  value={pwForm.currentPassword}
                  onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                  placeholder="Enter current password" required />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input type="password" name="newPassword" className="form-control"
                  value={pwForm.newPassword}
                  onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                  placeholder="Minimum 6 characters" required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input type="password" name="confirmPassword" className="form-control"
                  value={pwForm.confirmPassword}
                  onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder="Repeat new password" required />
              </div>
              {pwForm.newPassword && pwForm.confirmPassword && pwForm.newPassword !== pwForm.confirmPassword && (
                <div className="alert alert-error" style={{ marginBottom: 12 }}>Passwords do not match</div>
              )}
              <button type="submit" className="btn btn-primary mt-2" disabled={pwSaving}>
                {pwSaving ? <><span className="btn-spinner" />Changing...</> : '🔒 Change Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
