import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Modal } from '../components/shared/UIComponents';
import { needsAPI } from '../services/apiService';
import { downloadCsvFile, formatDate, formatDateTime, formatNumber, humanize } from '../utils';

const CATEGORY_OPTIONS = [
  'food_water',
  'medical_health',
  'education',
  'shelter_housing',
  'mental_health',
  'employment',
  'disaster_relief',
  'elderly_support',
  'women_safety',
  'childcare',
  'construction',
  'logistics',
  'technology',
  'general_support',
];

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'food_water',
  urgency: 'high',
  city: '',
  area: '',
  volunteersRequired: 2,
  affectedCount: 25,
  requiredSkills: '',
};

const URGENCY_ORDER = { critical: 0, high: 1, medium: 2, low: 3, minimal: 4 };

const getAgeLabel = (createdAt) => {
  if (!createdAt) return '-';
  const elapsedHours = Math.max(1, Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60)));
  if (elapsedHours < 24) return `${elapsedHours}h old`;
  return `${Math.floor(elapsedHours / 24)}d old`;
};

const NeedsPage = () => {
  const navigate = useNavigate();
  const [needs, setNeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('open');
  const [searchTerm, setSearchTerm] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [sortBy, setSortBy] = useState('urgency');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailNeed, setDetailNeed] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const loadNeeds = async (keepLoading = false) => {
    if (!keepLoading) setLoading(true);
    try {
      const response = await needsAPI.getAll({ status: 'all', limit: 100 });
      setNeeds(response.data.data || []);
    } catch (error) {
      toast.error('Unable to load active needs.');
    } finally {
      if (!keepLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadNeeds();
  }, []);

  const loadNeedDetail = async (id) => {
    setDetailLoading(true);
    try {
      const response = await needsAPI.getById(id);
      setDetailNeed(response.data.data);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Could not load full incident details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredNeeds = [...needs]
    .filter((need) => (statusTab === 'all' ? true : (need.status || 'open') === statusTab))
    .filter((need) => (urgencyFilter === 'all' ? true : need.urgency === urgencyFilter))
    .filter((need) => {
      const search = searchTerm.toLowerCase();
      return (
        need.title?.toLowerCase().includes(search) ||
        need.location?.city?.toLowerCase().includes(search) ||
        need.location?.area?.toLowerCase().includes(search)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'affected') return (b.affectedCount || 0) - (a.affectedCount || 0);
      if (sortBy === 'volunteers') {
        const aGap = (a.volunteersRequired || 0) - (a.volunteersAssigned?.length || 0);
        const bGap = (b.volunteersRequired || 0) - (b.volunteersAssigned?.length || 0);
        return bGap - aGap;
      }
      if (sortBy === 'recent') return new Date(b.createdAt) - new Date(a.createdAt);
      return (URGENCY_ORDER[a.urgency] ?? 10) - (URGENCY_ORDER[b.urgency] ?? 10);
    });

  const openCount = needs.filter((need) => need.status === 'open').length;
  const assignedCount = needs.filter((need) => need.status === 'assigned').length;
  const overdueCount = needs.filter((need) => need.status === 'open' && getAgeLabel(need.createdAt).includes('d')).length;
  const totalAffected = needs.reduce((sum, need) => sum + (need.affectedCount || 0), 0);

  const handleResolve = async (id, title) => {
    try {
      await needsAPI.updateStatus(id, 'resolved');
      toast.success(`Marked "${title}" as resolved.`);
      loadNeeds(true);
      if (detailNeed?._id === id) {
        setDetailNeed((current) => ({ ...current, status: 'resolved', completedAt: new Date().toISOString() }));
      }
    } catch (error) {
      toast.error('Failed to update the incident status.');
    }
  };

  const handleExportList = () => {
    const rows = filteredNeeds.map((need) => ({
      title: need.title,
      category: humanize(need.category),
      urgency: need.urgency,
      status: need.status,
      city: need.location?.city || '',
      area: need.location?.area || '',
      affectedCount: need.affectedCount || 0,
      volunteersRequired: need.volunteersRequired || 0,
      volunteersAssigned: need.volunteersAssigned?.length || 0,
      createdAt: formatDateTime(need.createdAt),
    }));

    downloadCsvFile('smartvcs-needs-export.csv', rows);
    toast.success('Incident list exported as CSV.');
  };

  const handleCreateNeed = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await needsAPI.create({
        title: form.title,
        description: form.description,
        category: form.category,
        urgency: form.urgency,
        location: { city: form.city, area: form.area },
        volunteersRequired: Number(form.volunteersRequired),
        affectedCount: Number(form.affectedCount),
        requiredSkills: form.requiredSkills
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      });

      toast.success('New incident added to the coordination queue.');
      setForm(INITIAL_FORM);
      setShowCreateModal(false);
      loadNeeds(true);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to create this incident.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddProgressNote = async () => {
    if (!detailNeed?._id || !noteDraft.trim()) {
      toast.error('Write a progress note before saving.');
      return;
    }

    setNoteSaving(true);
    try {
      const response = await needsAPI.addProgress(detailNeed._id, noteDraft.trim());
      setDetailNeed(response.data.data);
      setNoteDraft('');
      toast.success('Progress note added.');
      loadNeeds(true);
    } catch (error) {
      toast.error('Unable to save the progress note.');
    } finally {
      setNoteSaving(false);
    }
  };

  return (
    <div className="page-shell fade-in">
      <section className="hero-panel">
        <div className="hero-header">
          <div>
            <div className="eyebrow">Operations board</div>
            <h2 style={{ fontSize: 30, marginBottom: 8 }}>Incident demand is now easier to manage end to end</h2>
            <p className="muted">
              Review demand by status, track aging incidents, export live data, and log operational progress on each case.
            </p>
          </div>

          <div className="toolbar-group">
            <button type="button" className="btn btn-outline" onClick={handleExportList}>
              Export list
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              Log incident
            </button>
          </div>
        </div>

        <div className="summary-grid">
          <div className="metric-card">
            <div className="metric-label">Open</div>
            <div className="metric-value">{formatNumber(openCount)}</div>
            <div className="metric-note">Awaiting assignment</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Assigned</div>
            <div className="metric-value">{formatNumber(assignedCount)}</div>
            <div className="metric-note">Currently moving through delivery</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Aging incidents</div>
            <div className="metric-value">{formatNumber(overdueCount)}</div>
            <div className="metric-note">Open incidents older than one day</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">People affected</div>
            <div className="metric-value">{formatNumber(totalAffected)}</div>
            <div className="metric-note">Total impact footprint across tracked incidents</div>
          </div>
        </div>
      </section>

      <section className="toolbar">
        <div className="pill-tabs">
          {['open', 'assigned', 'resolved', 'all'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`pill-tab ${statusTab === tab ? 'active' : ''}`}
              onClick={() => setStatusTab(tab)}
            >
              {tab === 'all' ? 'All incidents' : tab}
            </button>
          ))}
        </div>

        <div className="toolbar-group">
          <label className="search-field">
            <span>Find</span>
            <input
              type="text"
              placeholder="Search title, city, or area"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
          <select className="filter-select" value={urgencyFilter} onChange={(event) => setUrgencyFilter(event.target.value)}>
            <option value="all">All urgency</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className="filter-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="urgency">Sort by urgency</option>
            <option value="recent">Sort by most recent</option>
            <option value="affected">Sort by people affected</option>
            <option value="volunteers">Sort by volunteer gap</option>
          </select>
        </div>
      </section>

      {loading ? (
        <section className="hero-panel">
          <div className="empty-state">
            <div className="icon">Sync</div>
            <p>Loading incident board...</p>
          </div>
        </section>
      ) : (
        <section className="list-grid">
          {filteredNeeds.length > 0 ? (
            filteredNeeds.map((need) => {
              const assigned = need.volunteersAssigned?.length || 0;
              const volunteerGap = Math.max(0, (need.volunteersRequired || 0) - assigned);

              return (
                <article className="incident-card" key={need._id}>
                  <div className="incident-header">
                    <div>
                      <div className="incident-title">{need.title}</div>
                      <div className="incident-meta">
                        {humanize(need.category)} in {need.location?.area || need.location?.city || 'Unknown area'}
                      </div>
                    </div>
                    <span className={`badge badge-${need.urgency}`}>{need.urgency}</span>
                  </div>

                  <p className="incident-description">{need.description}</p>

                  <div className="soft-divider" />

                  <div className="data-row">
                    <span className="muted">People affected</span>
                    <strong>{formatNumber(need.affectedCount || 0)}</strong>
                  </div>
                  <div className="data-row">
                    <span className="muted">Volunteer coverage</span>
                    <strong>
                      {assigned}/{need.volunteersRequired || 1}
                    </strong>
                  </div>
                  <div className="data-row">
                    <span className="muted">Status</span>
                    <span className={`badge badge-${need.status}`}>{need.status}</span>
                  </div>
                  <div className="data-row">
                    <span className="muted">Incident age</span>
                    <strong>{getAgeLabel(need.createdAt)}</strong>
                  </div>
                  <div className="data-row">
                    <span className="muted">Progress notes</span>
                    <strong>{need.progressNotes?.length || 0}</strong>
                  </div>

                  <div className="score-bar">
                    <div
                      className="score-bar-fill"
                      style={{ width: `${Math.min(100, ((assigned || 0) / Math.max(1, need.volunteersRequired || 1)) * 100)}%` }}
                    />
                  </div>

                  <div className="toolbar-group">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => loadNeedDetail(need._id)}>
                      {detailLoading && detailNeed?._id === need._id ? 'Loading...' : 'View details'}
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/matching')}>
                      Smart match
                    </button>
                    {need.status !== 'resolved' ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleResolve(need._id, need.title)}
                      >
                        Resolve ({volunteerGap} gap)
                      </button>
                    ) : (
                      <span className="badge badge-resolved">Resolved</span>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <section className="hero-panel" style={{ gridColumn: '1 / -1' }}>
              <div className="empty-state">
                <div className="icon">Calm</div>
                <p>No incidents match your current filters.</p>
              </div>
            </section>
          )}
        </section>
      )}

      <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Log a New Incident">
        <form className="stack" onSubmit={handleCreateNeed}>
          <div className="form-group">
            <label>Incident title</label>
            <input
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Emergency food supplies for flood victims"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Describe the need, urgency, and current field context."
              rows={4}
              required
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label>Category</label>
              <select
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              >
                {CATEGORY_OPTIONS.map((category) => (
                  <option key={category} value={category}>
                    {humanize(category)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Urgency</label>
              <select
                value={form.urgency}
                onChange={(event) => setForm((current) => ({ ...current, urgency: event.target.value }))}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label>City</label>
              <input
                value={form.city}
                onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))}
                placeholder="Bengaluru"
                required
              />
            </div>
            <div className="form-group">
              <label>Area</label>
              <input
                value={form.area}
                onChange={(event) => setForm((current) => ({ ...current, area: event.target.value }))}
                placeholder="Koramangala"
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label>Volunteers required</label>
              <input
                type="number"
                min="1"
                value={form.volunteersRequired}
                onChange={(event) =>
                  setForm((current) => ({ ...current, volunteersRequired: event.target.value }))
                }
                required
              />
            </div>
            <div className="form-group">
              <label>People affected</label>
              <input
                type="number"
                min="1"
                value={form.affectedCount}
                onChange={(event) => setForm((current) => ({ ...current, affectedCount: event.target.value }))}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Required skills</label>
            <input
              value={form.requiredSkills}
              onChange={(event) => setForm((current) => ({ ...current, requiredSkills: event.target.value }))}
              placeholder="logistics, food_water, medical_health"
            />
          </div>

          <div className="toolbar-group" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create incident'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title={detailNeed ? detailNeed.title : 'Incident details'}
        width={760}
      >
        {detailNeed ? (
          <div className="stack">
            <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
              <div className="metric-card">
                <div className="metric-label">Urgency</div>
                <div className="metric-value" style={{ fontSize: 24 }}>{humanize(detailNeed.urgency)}</div>
                <div className="metric-note">Status: {detailNeed.status}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Affected</div>
                <div className="metric-value" style={{ fontSize: 24 }}>{formatNumber(detailNeed.affectedCount || 0)}</div>
                <div className="metric-note">People impacted</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Volunteers</div>
                <div className="metric-value" style={{ fontSize: 24 }}>
                  {(detailNeed.volunteersAssigned?.length || 0)}/{detailNeed.volunteersRequired || 1}
                </div>
                <div className="metric-note">Assigned coverage</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Opened</div>
                <div className="metric-value" style={{ fontSize: 24 }}>{getAgeLabel(detailNeed.createdAt)}</div>
                <div className="metric-note">{formatDate(detailNeed.createdAt)}</div>
              </div>
            </div>

            <div className="section-card" style={{ padding: 18 }}>
              <div className="panel-header" style={{ marginBottom: 12 }}>
                <div>
                  <div className="eyebrow">Context</div>
                  <h3>Incident overview</h3>
                </div>
                {detailNeed.status !== 'resolved' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleResolve(detailNeed._id, detailNeed.title)}>
                    Mark resolved
                  </button>
                )}
              </div>
              <p className="incident-description">{detailNeed.description}</p>
              <div className="soft-divider" style={{ margin: '14px 0' }} />
              <div className="form-grid">
                <div>
                  <div className="metric-label">Location</div>
                  <div>{detailNeed.location?.area ? `${detailNeed.location.area}, ` : ''}{detailNeed.location?.city || 'Unknown city'}</div>
                </div>
                <div>
                  <div className="metric-label">Required skills</div>
                  <div>{detailNeed.requiredSkills?.length ? detailNeed.requiredSkills.map(humanize).join(', ') : 'Not specified'}</div>
                </div>
                <div>
                  <div className="metric-label">Created</div>
                  <div>{formatDateTime(detailNeed.createdAt)}</div>
                </div>
                <div>
                  <div className="metric-label">Completed</div>
                  <div>{detailNeed.completedAt ? formatDateTime(detailNeed.completedAt) : 'Still active'}</div>
                </div>
              </div>
            </div>

            <div className="section-card" style={{ padding: 18 }}>
              <div className="panel-header" style={{ marginBottom: 12 }}>
                <div>
                  <div className="eyebrow">Progress</div>
                  <h3>Coordinator notes</h3>
                </div>
              </div>

              <div className="form-group">
                <label>Add progress note</label>
                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  placeholder="Document field updates, blockers, or next actions."
                />
              </div>

              <div className="toolbar-group" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleAddProgressNote} disabled={noteSaving}>
                  {noteSaving ? 'Saving...' : 'Save note'}
                </button>
              </div>

              <div className="stack" style={{ marginTop: 16 }}>
                {detailNeed.progressNotes?.length ? (
                  detailNeed.progressNotes
                    .slice()
                    .reverse()
                    .map((note, index) => (
                      <div className="card" key={`${detailNeed._id}-note-${index}`} style={{ padding: 14 }}>
                        <div className="incident-header" style={{ marginBottom: 8 }}>
                          <strong>Progress update</strong>
                          <span className="muted">{formatDateTime(note.addedAt)}</span>
                        </div>
                        <p className="incident-description">{note.note}</p>
                      </div>
                    ))
                ) : (
                  <div className="empty-state">
                    <div className="icon">Notes</div>
                    <p>No progress notes have been logged yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="icon">Load</div>
            <p>Incident details are loading.</p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default NeedsPage;
