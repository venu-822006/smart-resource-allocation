import React, { useState, useEffect } from 'react';
import { matchingAPI } from '../../services/apiService';
import { ScoreBar, Spinner, EmptyState, UrgencyBadge } from '../shared/UIComponents';

const MatchingPanel = ({ need, onAssigned }) => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(null);

  useEffect(() => {
    if (!need) return;
    setLoading(true);
    matchingAPI.getForNeed(need._id, 8)
      .then(({ data }) => setMatches(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [need?._id]);

  const handleAssign = async (volunteerId) => {
    setAssigning(volunteerId);
    try {
      await matchingAPI.assign({ volunteerId, needId: need._id });
      setMatches(prev => prev.map(m =>
        m.volunteer._id === volunteerId ? { ...m, assigned: true } : m
      ));
      onAssigned?.();
    } catch (err) { alert(err.response?.data?.message || 'Assignment failed'); }
    finally { setAssigning(null); }
  };

  if (!need) return (
    <div className="card matching-empty">
      <EmptyState icon="⇄" message="Select a need from the left to view smart volunteer matches" />
    </div>
  );

  const scoreColor = (score) => score > 70 ? 'var(--success)' : score > 45 ? 'var(--warning)' : 'var(--danger)';

  return (
    <div className="matching-panel fade-in">
      {/* Selected need info */}
      <div className="card need-summary" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{need.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
              📍 {need.location.area}, {need.location.city}
            </div>
          </div>
          <UrgencyBadge urgency={need.urgency} />
        </div>
        <div style={{ display: 'flex', gap: 14, marginTop: 12 }}>
          <div className="need-stat"><span>👥</span><span>{need.affectedCount} affected</span></div>
          <div className="need-stat"><span>🎯</span><span>{need.volunteersRequired - (need.volunteersAssigned?.length || 0)} more needed</span></div>
          {need.requiredSkills?.length > 0 && (
            <div className="need-stat"><span>🛠</span><span>{need.requiredSkills.join(', ')}</span></div>
          )}
        </div>
      </div>

      {/* Matches */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700 }}>
          🤖 AI-Matched Volunteers ({matches.length})
        </h3>
        <button
          className="btn btn-accent btn-sm"
          onClick={() => matchingAPI.runAuto().then(() => alert('Auto-match complete'))}
        >
          ⚡ Auto-Match All
        </button>
      </div>

      {loading ? <Spinner /> : matches.length === 0 ? (
        <EmptyState icon="◉" message="No available volunteers found in this area" />
      ) : (
        <div className="match-list">
          {matches.map(({ volunteer, matchScore, scoreBreakdown, assigned }, i) => (
            <div key={volunteer._id} className={`card match-card ${assigned ? 'assigned' : ''}`}>
              <div className="match-header">
                <div className="match-rank">#{i + 1}</div>
                <div className="vol-avatar">{volunteer.name?.[0]?.toUpperCase()}</div>
                <div className="vol-info">
                  <div className="vol-name">{volunteer.name}</div>
                  <div className="vol-location">📍 {volunteer.location?.area}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="match-score" style={{ color: scoreColor(matchScore) }}>{matchScore}%</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>match</div>
                </div>
              </div>

              {/* Score breakdown */}
              <div className="score-breakdown">
                {scoreBreakdown && Object.entries({
                  'Skill': scoreBreakdown.skillMatch,
                  'Location': scoreBreakdown.locationScore,
                  'Availability': scoreBreakdown.availabilityScore,
                  'Experience': scoreBreakdown.experienceScore
                }).map(([label, val]) => (
                  <div key={label} className="breakdown-row">
                    <span>{label}</span>
                    <ScoreBar score={Math.round(val)} />
                  </div>
                ))}
              </div>

              {/* Skills */}
              {volunteer.skills?.length > 0 && (
                <div className="vol-skills">
                  {volunteer.skills.slice(0, 4).map(s => (
                    <span key={s.category} className={`chip ${need.requiredSkills?.includes(s.category) ? 'active' : ''}`}>
                      {s.category.replace('_',' ')}
                    </span>
                  ))}
                </div>
              )}

              <button
                className={`btn btn-sm ${assigned ? 'btn-ghost' : 'btn-primary'}`}
                style={{ width: '100%', marginTop: 10, justifyContent: 'center' }}
                onClick={() => !assigned && handleAssign(volunteer._id)}
                disabled={assigned || assigning === volunteer._id}
              >
                {assigned ? '✓ Assigned' : assigning === volunteer._id ? 'Assigning...' : 'Assign Volunteer'}
              </button>
            </div>
          ))}
        </div>
      )}

      <style>{`
        .matching-panel { height: 100%; }
        .need-stat { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text-secondary); }
        .match-list { display: flex; flex-direction: column; gap: 12px; }
        .match-card { padding: 14px; transition: transform 0.2s; border: 1.5px solid var(--border-light); }
        .match-card:hover { transform: translateY(-1px); border-color: var(--primary); }
        .match-card.assigned { border-color: var(--success); background: #f0faf5; }
        .match-header { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
        .match-rank { font-size: 11px; font-weight: 700; color: var(--text-muted); width: 22px; }
        .vol-avatar { width: 34px; height: 34px; background: var(--primary-light); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; color: #fff; font-size: 14px; flex-shrink: 0; }
        .vol-info { flex: 1; }
        .vol-name { font-weight: 600; font-size: 13px; }
        .vol-location { font-size: 11px; color: var(--text-muted); }
        .match-score { font-size: 20px; font-weight: 800; line-height: 1; }
        .score-breakdown { display: flex; flex-direction: column; gap: 5px; margin-bottom: 10px; }
        .breakdown-row { display: grid; grid-template-columns: 80px 1fr; gap: 8px; align-items: center; font-size: 11px; color: var(--text-secondary); }
        .vol-skills { display: flex; flex-wrap: wrap; gap: 4px; }
        .chip { padding: 2px 8px; border-radius: 100px; font-size: 10px; font-weight: 600; border: 1.5px solid var(--border); background: var(--bg); color: var(--text-secondary); }
        .chip.active { background: var(--primary); border-color: var(--primary); color: #fff; }
      `}</style>
    </div>
  );
};

export default MatchingPanel;
