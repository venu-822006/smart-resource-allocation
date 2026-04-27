import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const STEPS = [
  { id: 'welcome', title: 'Welcome to SmartVCS' },
  { id: 'role', title: 'Your Role' },
  { id: 'action', title: 'Take Action' }
];

const OnboardingWizard = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState('volunteer');
  const navigate = useNavigate();

  const finish = () => {
    localStorage.setItem('onboardingComplete', 'true');
    onComplete?.();
  };

  const selectRole = (r) => {
    setRole(r);
    setStep(2);
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 9999, backdropFilter: 'blur(4px)' }}>
      <div className="card" style={{ maxWidth: 520, width: '90%', padding: 32, animation: 'fadeIn 0.3s ease' }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            Step {step + 1} of {STEPS.length}
          </div>
          <h2 style={{ margin: 0, fontSize: 22 }}>{STEPS[step].title}</h2>
        </div>

        {step === 0 && (
          <div>
            <p style={{ lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              SmartVCS connects volunteers with communities that need them. 
              Let's get your command center configured in under 60 seconds.
            </p>
            <ul style={{ paddingLeft: 18, color: 'var(--text-secondary)', lineHeight: 1.8, margin: '16px 0' }}>
              <li>Track incidents and demand in real-time</li>
              <li>Match volunteers using AI scoring</li>
              <li>Export reports and monitor impact</li>
            </ul>
          </div>
        )}

        {step === 1 && (
          <div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
              Select your primary role to personalize your dashboard:
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {[
                { id: 'volunteer', label: 'Volunteer', desc: 'Respond to field needs' },
                { id: 'coordinator', label: 'Coordinator', desc: 'Manage incidents & assignments' },
                { id: 'team_leader', label: 'Team Leader', desc: 'Lead on-ground operations' },
                { id: 'admin', label: 'Admin', desc: 'Full system access' }
              ].map(r => (
                <button
                  key={r.id}
                  onClick={() => selectRole(r.id)}
                  className="btn btn-outline"
                  style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '14px 16px' }}
                >
                  <div>
                    <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{r.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>{r.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p style={{ color: 'var(--text-secondary)' }}>
              You're all set. Here are the best first actions for a <strong>{role.replace('_', ' ')}</strong>:
            </p>
            <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => { navigate('/needs'); finish(); }}>
                View Open Incidents
              </button>
              <button className="btn btn-outline" onClick={() => { navigate('/dashboard'); finish(); }}>
                Go to Dashboard
              </button>
              {role === 'admin' || role === 'coordinator' ? (
                <button className="btn btn-outline" onClick={() => { navigate('/volunteers'); finish(); }}>
                  Browse Volunteers
                </button>
              ) : null}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28 }}>
          {step > 0 && step < 2 ? (
            <button className="btn btn-ghost" onClick={() => setStep(s => s - 1)}>Back</button>
          ) : <span />}
          
          {step !== 1 && (
            <button className="btn btn-primary" onClick={step === 2 ? finish : () => setStep(s => s + 1)}>
              {step === 0 ? 'Next' : 'Get Started'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;