import React, { useState } from 'react';
import { needsAPI } from '../../services/apiService';

const CATEGORIES = ['food_water','medical_health','shelter_housing','education','mental_health','employment','disaster_relief','elderly_support','child_welfare','women_safety'];
const SKILLS = ['medical','education','construction','counseling','logistics','it_tech','legal','nutrition','childcare','elderly_care','translation','fundraising'];

const NeedForm = ({ onSubmit, onCancel, initial = {} }) => {
  const [form, setForm] = useState({
    title: initial.title || '',
    description: initial.description || '',
    category: initial.category || 'food_water',
    urgency: initial.urgency || 'medium',
    location: { area: initial.location?.area || '', city: initial.location?.city || '' },
    affectedCount: initial.affectedCount || 1,
    volunteersRequired: initial.volunteersRequired || 1,
    requiredSkills: initial.requiredSkills || [],
    source: { type: 'manual' }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => setForm(f => ({ ...f, [field]: value }));
  const handleLocation = (field, value) => setForm(f => ({ ...f, location: { ...f.location, [field]: value } }));
  const toggleSkill = (skill) => setForm(f => ({
    ...f,
    requiredSkills: f.requiredSkills.includes(skill) ? f.requiredSkills.filter(s => s !== skill) : [...f.requiredSkills, skill]
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await needsAPI.create(form);
      onSubmit(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create need');
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="form-error">{error}</div>}
      <div className="grid-2">
        <div className="form-group">
          <label>Title *</label>
          <input value={form.title} onChange={e => handleChange('title', e.target.value)} placeholder="Brief description of the need" required />
        </div>
        <div className="form-group">
          <label>Category *</label>
          <select value={form.category} onChange={e => handleChange('category', e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_',' ')}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>Description *</label>
        <textarea value={form.description} onChange={e => handleChange('description', e.target.value)} rows={3} placeholder="Detailed description..." required />
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label>Urgency Level *</label>
          <select value={form.urgency} onChange={e => handleChange('urgency', e.target.value)}>
            {['critical','high','medium','low'].map(u => <option key={u} value={u}>{u.charAt(0).toUpperCase()+u.slice(1)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>People Affected</label>
          <input type="number" min={1} value={form.affectedCount} onChange={e => handleChange('affectedCount', +e.target.value)} />
        </div>
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label>Area / Locality *</label>
          <input value={form.location.area} onChange={e => handleLocation('area', e.target.value)} placeholder="e.g. Koramangala" required />
        </div>
        <div className="form-group">
          <label>City *</label>
          <input value={form.location.city} onChange={e => handleLocation('city', e.target.value)} placeholder="e.g. Bengaluru" required />
        </div>
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label>Volunteers Needed</label>
          <input type="number" min={1} value={form.volunteersRequired} onChange={e => handleChange('volunteersRequired', +e.target.value)} />
        </div>
        <div className="form-group">
          <label>Data Source</label>
          <select value={form.source.type} onChange={e => handleChange('source', { type: e.target.value })}>
            {['manual','field_report','survey','ngo_partner','community_call'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>Required Skills</label>
        <div className="skill-chips">
          {SKILLS.map(skill => (
            <button
              key={skill} type="button"
              className={`chip ${form.requiredSkills.includes(skill) ? 'active' : ''}`}
              onClick={() => toggleSkill(skill)}
            >
              {skill.replace('_',' ')}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving...' : 'Report Need'}
        </button>
      </div>

      <style>{`
        .form-error { background: #fce8ea; color: var(--danger); padding: 8px 12px; border-radius: 6px; font-size: 12px; margin-bottom: 14px; }
        .skill-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .chip { padding: 4px 12px; border-radius: 100px; border: 1.5px solid var(--border); background: var(--bg); font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.15s; color: var(--text-secondary); font-family: var(--font-main); }
        .chip.active { background: var(--primary); border-color: var(--primary); color: #fff; }
        .chip:hover:not(.active) { border-color: var(--primary); color: var(--primary); }
      `}</style>
    </form>
  );
};

export default NeedForm;
