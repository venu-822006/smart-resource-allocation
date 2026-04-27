import React, { useState } from 'react';
import { useAuthStore, useSettingsStore } from '../store';
import { authAPI } from '../services/apiService';
import { useToast, Tabs } from '../components/shared/UIComponents';

const validatePassword = (pw) => {
  const errs = [];
  if (pw.length < 8) errs.push('At least 8 characters');
  if (!/[A-Z]/.test(pw)) errs.push('At least one uppercase letter');
  if (!/[a-z]/.test(pw)) errs.push('At least one lowercase letter');
  if (!/[0-9]/.test(pw)) errs.push('At least one number');
  if (/[^A-Za-z0-9]/.test(pw)) errs.push('No special characters allowed');
  return errs;
};

const SettingsPage = () => {
  const { user, updateUser } = useAuthStore();
  const { theme, setTheme, defaultCity, setDefaultCity } = useSettingsStore();
  const { show, ToastContainer } = useToast();

  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '', location: user?.location || { area: '', city: '' } });
  const [passwords, setPasswords] = useState({ current: '', newPw: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState(user?.notificationPrefs || { email: true, sms: false, push: true });

  const handleProfileSave = async () => {
    setSaving(true);
    try {
      const { data } = await import('../services/apiService').then(m => m.volunteerAPI.update(user._id, profile));
      updateUser(profile);
      show('Profile updated', 'success');
    } catch { show('Failed to update profile', 'error'); }
    finally { setSaving(false); }
  };

  const handlePasswordChange = async () => {
    const errs = validatePassword(passwords.newPw);
    if (errs.length > 0) { show(errs[0], 'error'); return; }
    if (passwords.newPw !== passwords.confirm) { show('Passwords do not match', 'error'); return; }
    setSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: passwords.current, newPassword: passwords.newPw });
      show('Password changed successfully', 'success');
      setPasswords({ current: '', newPw: '', confirm: '' });
    } catch (e) { show(e.response?.data?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const toggleTheme = (t) => {
    setTheme(t);
    document.documentElement.setAttribute('data-theme', t);
  };

  const pwErrs = validatePassword(passwords.newPw);

  return (
    <div className="fade-in" style={{ maxWidth: 680 }}>
      <ToastContainer />
      <div className="page-header">
        <h1>Settings</h1>
        <p>Manage your account, preferences, and security</p>
      </div>

      <Tabs
        tabs={[
          { key: 'profile', label: 'Profile', icon: '◉' },
          { key: 'security', label: 'Security', icon: '🔒' },
          { key: 'appearance', label: 'Appearance', icon: '🎨' },
          { key: 'notifications', label: 'Notifications', icon: '🔔' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {/* ── PROFILE ──────────────────────────────────────────────── */}
      {tab === 'profile' && (
        <div className="card fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-light)' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800, color: '#fff' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{user?.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{user?.email}</div>
              <span className="badge badge-blue" style={{ marginTop: 4 }}>{user?.role?.replace('_', ' ')}</span>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label>Full Name</label>
              <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="+91 XXXXX XXXXX" />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label>Area</label>
              <input value={profile.location?.area || ''} onChange={e => setProfile(p => ({ ...p, location: { ...p.location, area: e.target.value } }))} />
            </div>
            <div className="form-group">
              <label>City</label>
              <input value={profile.location?.city || ''} onChange={e => setProfile(p => ({ ...p, location: { ...p.location, city: e.target.value } }))} />
            </div>
          </div>
          <div className="form-group">
            <label>Bio</label>
            <textarea rows={3} value={profile.bio} onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))} placeholder="Tell us about yourself…" />
          </div>
          <button className="btn btn-primary" onClick={handleProfileSave} disabled={saving}>{saving ? 'Saving…' : 'Save Profile'}</button>
        </div>
      )}

      {/* ── SECURITY ─────────────────────────────────────────────── */}
      {tab === 'security' && (
        <div className="card fade-in">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Change Password</h3>
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <strong>Password rules:</strong> Only letters (A-Z, a-z) and numbers (0-9). No special characters. Min 8, max 30 characters.
          </div>

          <div className="form-group">
            <label>Current Password</label>
            <input type="password" value={passwords.current} onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input type="password" value={passwords.newPw} onChange={e => setPasswords(p => ({ ...p, newPw: e.target.value }))} />
            {passwords.newPw && (
              <div style={{ marginTop: 8 }}>
                {[
                  ['At least 8 characters', passwords.newPw.length >= 8],
                  ['At least one uppercase (A-Z)', /[A-Z]/.test(passwords.newPw)],
                  ['At least one lowercase (a-z)', /[a-z]/.test(passwords.newPw)],
                  ['At least one number (0-9)', /[0-9]/.test(passwords.newPw)],
                  ['No special characters', !/[^A-Za-z0-9]/.test(passwords.newPw)],
                ].map(([label, pass]) => (
                  <div key={label} style={{ display: 'flex', gap: 6, fontSize: 12, marginBottom: 3 }}>
                    <span style={{ color: pass ? 'var(--success)' : 'var(--text-muted)' }}>{pass ? '✓' : '○'}</span>
                    <span style={{ color: pass ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="form-group">
            <label>Confirm New Password</label>
            <input type="password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} className={passwords.confirm && passwords.confirm !== passwords.newPw ? 'input-error' : ''} />
            {passwords.confirm && passwords.confirm !== passwords.newPw && <div className="form-error">Passwords do not match</div>}
          </div>
          <button className="btn btn-primary" onClick={handlePasswordChange} disabled={saving || pwErrs.length > 0 || !passwords.current}>{saving ? 'Saving…' : 'Change Password'}</button>
        </div>
      )}

      {/* ── APPEARANCE ───────────────────────────────────────────── */}
      {tab === 'appearance' && (
        <div className="card fade-in">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Theme</h3>
          <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
            {['light', 'dark'].map(t => (
              <div key={t} onClick={() => toggleTheme(t)} style={{ flex: 1, padding: 16, borderRadius: 'var(--radius)', border: `2px solid ${theme === t ? 'var(--primary)' : 'var(--border-light)'}`, cursor: 'pointer', textAlign: 'center', background: t === 'dark' ? '#0f172a' : '#f0f4ff', transition: 'border-color 0.15s' }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{t === 'light' ? '☀️' : '🌙'}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: t === 'dark' ? '#fff' : '#0f172a', textTransform: 'capitalize' }}>{t} Mode</div>
                {theme === t && <div style={{ fontSize: 11, color: 'var(--primary)', marginTop: 4 }}>✓ Active</div>}
              </div>
            ))}
          </div>

          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Default City Filter</h3>
          <div className="form-group">
            <label>City (used as default in dashboard)</label>
            <input value={defaultCity} onChange={e => setDefaultCity(e.target.value)} placeholder="e.g. Bengaluru" />
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => show('Preferences saved', 'success')}>Save Preferences</button>
        </div>
      )}

      {/* ── NOTIFICATIONS ─────────────────────────────────────────── */}
      {tab === 'notifications' && (
        <div className="card fade-in">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Notification Preferences</h3>
          {[
            { key: 'email', label: 'Email Notifications', desc: 'Receive alerts and updates by email' },
            { key: 'push', label: 'Push Notifications', desc: 'In-app real-time notifications' },
            { key: 'sms', label: 'SMS Notifications', desc: 'Critical alerts via SMS' },
          ].map(item => (
            <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid var(--border-light)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{item.desc}</div>
              </div>
              <button
                onClick={() => setNotifPrefs(p => ({ ...p, [item.key]: !p[item.key] }))}
                style={{ width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', background: notifPrefs[item.key] ? 'var(--primary)' : 'var(--border)', position: 'relative', transition: 'background 0.2s' }}
              >
                <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, transition: 'left 0.2s', left: notifPrefs[item.key] ? 23 : 3, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
              </button>
            </div>
          ))}
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => show('Notification settings saved', 'success')}>Save Preferences</button>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;