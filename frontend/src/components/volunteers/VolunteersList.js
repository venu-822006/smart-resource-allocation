import React, { useEffect, useState, useCallback } from 'react';
import { volunteerAPI } from '../../services/apiService';
import { StatusBadge, Spinner, EmptyState, Pagination, ScoreBar } from '../shared/UIComponents';

const VolunteersList = ({ onSelectVolunteer }) => {
  const [volunteers, setVolunteers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: 'active' });
  const [page, setPage] = useState(1);
  const LIMIT = 12;

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await volunteerAPI.getAll({ ...filters, page, limit: LIMIT });
      setVolunteers(data.data); setTotal(data.total);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { fetch(); }, [fetch]);

  if (loading) return <Spinner />;

  return (
    <div className="volunteers-list fade-in">
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        {['active','inactive','deployed','on_leave'].map(s => (
          <button
            key={s}
            className={`btn btn-sm ${filters.status === s ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setFilters(f => ({ ...f, status: s })); setPage(1); }}
          >
            {s.replace('_',' ')}
          </button>
        ))}
      </div>

      {volunteers.length === 0 ? <EmptyState icon="◉" message="No volunteers found" /> : (
        <>
          <div className="vol-grid">
            {volunteers.map(vol => (
              <div key={vol._id} className="card vol-card" onClick={() => onSelectVolunteer?.(vol)}>
                <div className="vol-card-header">
                  <div className="vol-big-avatar">{vol.name?.[0]?.toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{vol.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>📍 {vol.location?.area}, {vol.location?.city}</div>
                    <StatusBadge status={vol.status} />
                  </div>
                </div>

                {vol.skills?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, margin: '10px 0' }}>
                    {vol.skills.slice(0, 3).map(s => (
                      <span key={s.category} style={{ padding: '2px 8px', borderRadius: 100, fontSize: 10, fontWeight: 600, background: 'var(--border-light)', color: 'var(--text-secondary)' }}>
                        {s.category?.replace('_',' ')}
                      </span>
                    ))}
                    {vol.skills.length > 3 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{vol.skills.length - 3}</span>}
                  </div>
                )}

                <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 10, marginTop: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Reliability</span>
                    <span style={{ fontWeight: 600 }}>{vol.performance?.reliabilityScore || 0}%</span>
                  </div>
                  <ScoreBar score={vol.performance?.reliabilityScore || 0} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 8, color: 'var(--text-muted)' }}>
                    <span>✅ {vol.performance?.tasksCompleted || 0} tasks</span>
                    <span>⏱ {vol.performance?.hoursContributed || 0}h</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} total={total} limit={LIMIT} onPage={setPage} />
        </>
      )}

      <style>{`
        .vol-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; margin-bottom: 14px; }
        .vol-card { cursor: pointer; transition: all 0.2s; }
        .vol-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); border-color: var(--primary) !important; }
        .vol-card-header { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 6px; }
        .vol-big-avatar { width: 40px; height: 40px; background: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; color: #fff; font-size: 16px; flex-shrink: 0; }
      `}</style>
    </div>
  );
};

export default VolunteersList;
