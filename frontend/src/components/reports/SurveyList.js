import React, { useEffect, useState } from 'react';
import { surveyAPI } from '../../services/apiService';
import { Spinner, EmptyState, StatusBadge, Modal } from '../shared/UIComponents';

const SURVEY_TYPES = ['field_assessment','community_needs','volunteer_feedback','impact_assessment'];

const SurveyList = () => {
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [processing, setProcessing] = useState(null);
  const [form, setForm] = useState({ title: '', type: 'field_assessment', location: { area: '', city: '' }, conductedAt: '', responses: [] });
  const [responseText, setResponseText] = useState('');

  const fetch = async () => {
    setLoading(true);
    try { const { data } = await surveyAPI.getAll(); setSurveys(data.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const surveyData = {
        ...form,
        responses: responseText.split('\n').filter(Boolean).map((line, i) => ({
          questionId: `q${i+1}`,
          question: `Field observation ${i+1}`,
          answer: line,
          answerType: 'text'
        }))
      };
      await surveyAPI.create(surveyData);
      setShowForm(false);
      fetch();
    } catch (err) { alert(err.response?.data?.message || 'Error submitting survey'); }
  };

  const handleProcess = async (id) => {
    setProcessing(id);
    try {
      const { data } = await surveyAPI.process(id);
      alert(`Processing complete: ${data.data.needsCreated} needs extracted`);
      fetch();
    } catch (err) { alert('Processing failed'); }
    finally { setProcessing(null); }
  };

  const handleProcessAll = async () => {
    try {
      const { data } = await surveyAPI.processAll();
      alert(`Processed ${data.data.surveysProcessed} surveys, extracted ${data.data.totalNeedsExtracted} needs`);
      fetch();
    } catch (err) { alert('Batch processing failed'); }
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ Submit Survey</button>
        <button className="btn btn-accent btn-sm" onClick={handleProcessAll}>⚡ Process All Pending</button>
      </div>

      {loading ? <Spinner /> : surveys.length === 0 ? <EmptyState icon="◻" message="No surveys submitted yet" /> : (
        <div className="table-wrapper card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr><th>Survey Title</th><th>Type</th><th>Location</th><th>Conducted</th><th>Needs Found</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {surveys.map(s => (
                <tr key={s._id}>
                  <td style={{ fontWeight: 600 }}>{s.title}</td>
                  <td><span style={{ fontSize: 12, textTransform: 'capitalize' }}>{s.type?.replace('_',' ')}</span></td>
                  <td style={{ fontSize: 12 }}>{s.location?.area}, {s.location?.city}</td>
                  <td style={{ fontSize: 12 }}>{s.conductedAt ? new Date(s.conductedAt).toLocaleDateString() : '—'}</td>
                  <td style={{ fontWeight: 600, color: s.extractedNeeds?.length > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
                    {s.extractedNeeds?.length || 0}
                  </td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>
                    {!s.isProcessed && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleProcess(s._id)}
                        disabled={processing === s._id}
                      >
                        {processing === s._id ? 'Processing...' : '⚙ Process'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Submit Field Survey" width={580}>
        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label>Survey Title *</label>
              <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} required />
            </div>
            <div className="form-group">
              <label>Survey Type *</label>
              <select value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))}>
                {SURVEY_TYPES.map(t => <option key={t} value={t}>{t.replace('_',' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label>Area *</label>
              <input value={form.location.area} onChange={e => setForm(f => ({...f, location: {...f.location, area: e.target.value}}))} required />
            </div>
            <div className="form-group">
              <label>City *</label>
              <input value={form.location.city} onChange={e => setForm(f => ({...f, location: {...f.location, city: e.target.value}}))} required />
            </div>
          </div>
          <div className="form-group">
            <label>Date Conducted *</label>
            <input type="date" value={form.conductedAt} onChange={e => setForm(f => ({...f, conductedAt: e.target.value}))} required />
          </div>
          <div className="form-group">
            <label>Field Observations (one per line)</label>
            <textarea
              rows={6}
              placeholder={"20 families need food supplies urgently\nChildren need school books and stationery\nElderly residents need medical assistance\n..."}
              value={responseText}
              onChange={e => setResponseText(e.target.value)}
            />
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Each line will be analyzed to automatically detect and classify community needs
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Survey</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SurveyList;
