import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store';
import { authAPI } from '../services/apiService';
import toast from 'react-hot-toast';

// Password rules: only A-Z, a-z, 0-9. Min 8, Max 30.
const validatePassword = (pw) => {
  const errors = [];
  if (pw.length < 8)              errors.push('At least 8 characters');
  if (pw.length > 30)             errors.push('Maximum 30 characters');
  if (!/[A-Z]/.test(pw))         errors.push('At least one uppercase letter (A-Z)');
  if (!/[a-z]/.test(pw))         errors.push('At least one lowercase letter (a-z)');
  if (!/[0-9]/.test(pw))         errors.push('At least one number (0-9)');
  if (/[^A-Za-z0-9]/.test(pw))   errors.push('No special characters allowed');
  return errors;
};

const PasswordStrength = ({ password }) => {
  if (!password) return null;
  const errors = validatePassword(password);
  const strength = Math.max(0, 5 - errors.length);
  const colors = ['#e63946', '#e63946', '#f4a261', '#f4a261', '#2d9d6e', '#2d9d6e'];
  const labels = ['', 'Weak', 'Weak', 'Fair', 'Good', 'Strong'];

  const rules = [
    { label: 'At least 8 characters',          pass: password.length >= 8 },
    { label: 'At least one uppercase (A-Z)',     pass: /[A-Z]/.test(password) },
    { label: 'At least one lowercase (a-z)',     pass: /[a-z]/.test(password) },
    { label: 'At least one number (0-9)',        pass: /[0-9]/.test(password) },
    { label: 'No special characters',            pass: !/[^A-Za-z0-9]/.test(password) },
  ];

  return (
    <div style={{ marginTop: 8 }}>
      {/* strength bar */}
      <div style={{ display: 'flex', gap: 3, marginBottom: 6 }}>
        {[1,2,3,4,5].map(i => (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= strength ? colors[strength] : 'var(--border)' }} />
        ))}
        <span style={{ fontSize: 11, fontWeight: 600, color: colors[strength], marginLeft: 8, whiteSpace: 'nowrap' }}>
          {labels[strength]}
        </span>
      </div>
      {/* rules checklist */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {rules.map(r => (
          <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
            <span style={{ color: r.pass ? 'var(--success)' : 'var(--text-muted)', fontSize: 12 }}>
              {r.pass ? '✓' : '○'}
            </span>
            <span style={{ color: r.pass ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ROLES = [
  { value: 'volunteer',        label: 'Volunteer',        desc: 'Field volunteer — respond to needs' },
  { value: 'team_leader',      label: 'Team Leader',       desc: 'Lead a group of volunteers on ground' },
  { value: 'coordinator',      label: 'Coordinator',       desc: 'Manage needs and assignments' },
  { value: 'field_supervisor', label: 'Field Supervisor',  desc: 'Supervise on-ground operations' },
  { value: 'data_analyst',     label: 'Data Analyst',      desc: 'View reports and analytics only' },
  { value: 'ngo_partner',      label: 'NGO Partner',       desc: 'External NGO — submit surveys and read reports' },
  { value: 'admin',            label: 'Admin',             desc: 'Full system access' },
];

const LoginPage = () => {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    location: { area: '', city: '' }, role: 'volunteer'
  });
  const [showPw, setShowPw]   = useState(false);
  const [pwErrors, setPwErrors] = useState([]);
  const [formError, setFormError] = useState('');
  const [loading, setLoading]  = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { login, error } = useAuthStore();
  const navigate = useNavigate();

  // Load Google Identity Services SDK
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);

  const handlePasswordChange = (val) => {
    setForm(f => ({ ...f, password: val }));
    setPwErrors(validatePassword(val));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setFormError('');
    const ok = await login(form.email, form.password);
    setLoading(false);
    if (ok) {
      toast.success('Successfully logged in!');
      navigate('/dashboard');
    } else {
      setFormError(error || 'Login failed');
      toast.error(error || 'Login failed. Please try again.');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = validatePassword(form.password);
    if (errors.length > 0) { setFormError(errors[0]); return; }
    if (form.password !== form.confirmPassword) { setFormError('Passwords do not match'); return; }

    setLoading(true);
    try {
      await authAPI.register({
        name: form.name, email: form.email, password: form.password,
        location: form.location, role: form.role
      });
      const ok = await login(form.email, form.password);
      if (ok) {
        toast.success('Account created successfully!');
        navigate('/dashboard');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Registration failed';
      setFormError(errorMsg);
      toast.error(errorMsg);
    } finally { setLoading(false); }
  };

  const handleGoogleSignIn = () => {
    if (!process.env.REACT_APP_GOOGLE_CLIENT_ID) {
      setFormError('Google Sign-In is not configured. Set REACT_APP_GOOGLE_CLIENT_ID in frontend/.env');
      return;
    }
    setGoogleLoading(true);
    window.google.accounts.id.initialize({
      client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
      callback: async (response) => {
        try {
          const { data } = await authAPI.googleAuth(response.credential);
          localStorage.setItem('token', data.token);
          toast.success('Google Sign-In successful!');
          navigate('/dashboard');
        } catch (err) {
          const errorMsg = err.response?.data?.message || 'Google sign-in failed';
          setFormError(errorMsg);
          toast.error(errorMsg);
        } finally { setGoogleLoading(false); }
      }
    });
    window.google.accounts.id.prompt();
  };

  const f = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <span style={{ fontSize: 36 }}>⬡</span>
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>SmartVCS</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Volunteer Coordination System</div>
          </div>
        </div>

        <div className="login-tagline">
          <h2>Connecting Volunteers<br />With Communities<br />That Need Them</h2>
          <p>Data-driven matching. Real-time coordination. Measurable impact.</p>
        </div>

        <div className="login-roles-preview">
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'rgba(255,255,255,0.35)', marginBottom: 12 }}>System Roles</div>
          {ROLES.map(r => (
            <div key={r.value} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#fff', minWidth: 120 }}>{r.label}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{r.desc}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-tabs">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setFormError(''); }}>Sign In</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setFormError(''); }}>Register</button>
          </div>

          {formError && (
            <div style={{ background: '#fce8ea', color: 'var(--danger)', padding: '8px 12px', borderRadius: 6, fontSize: 12, marginBottom: 14 }}>
              {formError}
            </div>
          )}

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            style={{
              width: '100%', padding: '10px', marginBottom: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              background: '#fff', border: '1.5px solid var(--border)', borderRadius: 6,
              fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-main)',
              color: '#3c4043'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.4c-.5 2.8-2.1 5.2-4.5 6.8v5.6h7.3c4.3-3.9 6.9-9.7 6.9-16.4z"/>
              <path fill="#34A853" d="M24 47c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.6c-2.2 1.5-5 2.3-8.6 2.3-6.6 0-12.2-4.5-14.2-10.5H2.2v5.8C6.2 41.8 14.5 47 24 47z"/>
              <path fill="#FBBC05" d="M9.8 28.4c-.5-1.5-.8-3-.8-4.4s.3-2.9.8-4.4v-5.8H2.2C.8 16.7 0 20.2 0 24s.8 7.3 2.2 10.2l7.6-5.8z"/>
              <path fill="#EA4335" d="M24 9.5c3.7 0 7 1.3 9.6 3.7l7.2-7.2C36.9 2.1 31.5 0 24 0 14.5 0 6.2 5.2 2.2 13.8l7.6 5.8C11.8 14 17.4 9.5 24 9.5z"/>
            </svg>
            {googleLoading ? 'Signing in...' : `${mode === 'login' ? 'Sign in' : 'Sign up'} with Google`}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>or with email</span>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label>Full Name *</label>
                  <input value={form.name} onChange={e => f('name', e.target.value)} placeholder="Your full name" required />
                </div>

                <div className="form-group">
                  <label>Role *</label>
                  <select value={form.role} onChange={e => f('role', e.target.value)}>
                    {ROLES.map(r => (
                      <option key={r.value} value={r.value}>{r.label} — {r.desc}</option>
                    ))}
                  </select>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label>Area</label>
                    <input value={form.location.area} onChange={e => f('location', { ...form.location, area: e.target.value })} placeholder="e.g. Koramangala" />
                  </div>
                  <div className="form-group">
                    <label>City</label>
                    <input value={form.location.city} onChange={e => f('location', { ...form.location, city: e.target.value })} placeholder="e.g. Bengaluru" />
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => f('email', e.target.value)} placeholder="you@example.com" required />
            </div>

            <div className="form-group">
              <label>Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => handlePasswordChange(e.target.value)}
                  placeholder="Min 8 chars, letters and numbers only"
                  required
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(s => !s)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-muted)' }}
                >
                  {showPw ? '🙈' : '👁'}
                </button>
              </div>
              {mode === 'register' && <PasswordStrength password={form.password} />}
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label>Confirm Password *</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={e => f('confirmPassword', e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  style={{ borderColor: form.confirmPassword && form.confirmPassword !== form.password ? 'var(--danger)' : '' }}
                />
                {form.confirmPassword && form.confirmPassword !== form.password && (
                  <div style={{ fontSize: 11, color: 'var(--danger)', marginTop: 4 }}>Passwords do not match</div>
                )}
              </div>
            )}

            {/* 🔥 NEW: Forgot Password Link */}
            {mode === 'login' && (
              <div style={{ textAlign: 'right', marginTop: '-10px', marginBottom: '15px' }}>
                <Link to="/forgot-password" style={{ fontSize: 12, color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>
                  Forgot Password?
                </Link>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '11px', marginTop: 4 }}
              disabled={loading || (mode === 'register' && pwErrors.length > 0)}
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        .login-page { display: flex; min-height: 100vh; }
        .login-left { flex: 1; background: var(--bg-sidebar); padding: 48px; display: flex; flex-direction: column; justify-content: space-between; overflow-y: auto; }
        .login-brand { display: flex; align-items: center; gap: 14px; margin-bottom: 32px; }
        .login-tagline h2 { font-size: 28px; font-weight: 800; color: #fff; line-height: 1.3; margin-bottom: 10px; }
        .login-tagline p { color: rgba(255,255,255,0.5); font-size: 13px; margin-bottom: 32px; }
        .login-roles-preview { margin-top: auto; }
        .login-right { width: 460px; display: flex; align-items: center; justify-content: center; background: var(--bg); padding: 40px 32px; overflow-y: auto; }
        .login-card { width: 100%; }
        .login-tabs { display: flex; margin-bottom: 20px; border: 1.5px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
        .login-tabs button { flex: 1; padding: 9px; border: none; background: none; font-family: var(--font-main); font-size: 13px; font-weight: 600; cursor: pointer; color: var(--text-secondary); }
        .login-tabs button.active { background: var(--primary); color: #fff; }
        @media (max-width: 768px) { .login-left { display: none; } .login-right { width: 100%; } }
      `}</style>
    </div>
  );
};

export default LoginPage;