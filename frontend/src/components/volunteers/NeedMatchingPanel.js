import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { matchingAPI, needsAPI } from '../../services/apiService';
import { humanize } from '../../utils';

const NeedMatchingPanel = ({ needId, onAssignSuccess }) => {
  const [need, setNeed] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [selectedVolunteers, setSelectedVolunteers] = useState([]);

  const loadMatchingData = async () => {
    setLoading(true);

    try {
      const [needRes, matchRes] = await Promise.all([
        needsAPI.getById(needId),
        matchingAPI.getForNeed(needId, 8),
      ]);

      const nextNeed = needRes.data.data;
      const nextMatches = matchRes.data.data || [];
      const requiredCount = Math.max(
        1,
        (nextNeed?.volunteersRequired || 1) - (nextNeed?.volunteersAssigned?.length || 0)
      );

      setNeed(nextNeed);
      setMatches(nextMatches);
      setSelectedVolunteers(nextMatches.slice(0, requiredCount).map((entry) => entry.volunteer._id));
    } catch (error) {
      toast.error('Unable to calculate the latest recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (needId) {
      loadMatchingData();
    }
  }, [needId]);

  const toggleSelection = (volunteerId) => {
    setSelectedVolunteers((current) =>
      current.includes(volunteerId)
        ? current.filter((id) => id !== volunteerId)
        : [...current, volunteerId]
    );
  };

  const handleDeploy = async () => {
    if (selectedVolunteers.length === 0) {
      toast.error('Select at least one volunteer to deploy.');
      return;
    }

    setAssigning(true);

    try {
      await Promise.all(
        selectedVolunteers.map((volunteerId) =>
          matchingAPI.assign({ volunteerId, needId })
        )
      );

      toast.success(`${selectedVolunteers.length} volunteers deployed successfully.`);
      await loadMatchingData();
      onAssignSuccess?.();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Deployment failed.');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <div className="empty-state">
        <div className="icon">AI</div>
        <p>Ranking the strongest responders for this incident...</p>
      </div>
    );
  }

  if (!need) {
    return (
      <div className="empty-state">
        <div className="icon">Miss</div>
        <p>Need details could not be loaded.</p>
      </div>
    );
  }

  const assignedCount = need.volunteersAssigned?.length || 0;
  const remainingSlots = Math.max(0, (need.volunteersRequired || 1) - assignedCount);

  return (
    <div className="stack">
      <div className="detail-card">
        <div className="incident-header">
          <div>
            <div className="incident-title">{need.title}</div>
            <div className="incident-meta">
              {humanize(need.category)} in {need.location?.city || 'Unknown city'}
            </div>
          </div>
          <span className={`badge badge-${need.urgency}`}>{need.urgency}</span>
        </div>
        <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginTop: 16 }}>
          <div>
            <div className="metric-label">Required</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{need.volunteersRequired || 1}</div>
          </div>
          <div>
            <div className="metric-label">Assigned</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{assignedCount}</div>
          </div>
          <div>
            <div className="metric-label">Open slots</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{remainingSlots}</div>
          </div>
        </div>
      </div>

      <div className="panel-header">
        <div>
          <div className="eyebrow">Recommendations</div>
          <h3>AI-ranked shortlist</h3>
        </div>
        <span className="badge badge-open">{selectedVolunteers.length} selected</span>
      </div>

      <div className="queue-list">
        {matches.length > 0 ? (
          matches.map((entry) => {
            const volunteer = entry.volunteer;
            const isSelected = selectedVolunteers.includes(volunteer._id);

            return (
              <button
                key={volunteer._id}
                type="button"
                className={`queue-item ${isSelected ? 'active' : ''}`}
                onClick={() => toggleSelection(volunteer._id)}
              >
                <div className="incident-header">
                  <div>
                    <div className="incident-title">{volunteer.name}</div>
                    <div className="incident-meta">
                      {volunteer.location?.city || 'Unknown city'} · reliability {volunteer.performance?.reliabilityScore || 0}
                    </div>
                  </div>
                  <span className="badge badge-open">{entry.matchScore}% match</span>
                </div>

                <div className="stack" style={{ gap: 10, marginTop: 14 }}>
                  {Object.entries(entry.scoreBreakdown || {}).map(([label, score]) => (
                    <div key={`${volunteer._id}-${label}`}>
                      <div className="incident-header" style={{ marginBottom: 6 }}>
                        <span className="muted">{humanize(label)}</span>
                        <strong>{score}</strong>
                      </div>
                      <div className="score-bar">
                        <div className="score-bar-fill" style={{ width: `${Math.max(8, score || 0)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </button>
            );
          })
        ) : (
          <div className="empty-state">
            <div className="icon">Gap</div>
            <p>No active volunteers currently meet the match threshold for this incident.</p>
          </div>
        )}
      </div>

      <button type="button" className="btn btn-primary" onClick={handleDeploy} disabled={assigning || selectedVolunteers.length === 0}>
        {assigning ? 'Deploying team...' : `Deploy ${selectedVolunteers.length} volunteer${selectedVolunteers.length === 1 ? '' : 's'}`}
      </button>
    </div>
  );
};

export default NeedMatchingPanel;
