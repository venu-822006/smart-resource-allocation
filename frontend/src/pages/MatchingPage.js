import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import NeedMatchingPanel from '../components/volunteers/NeedMatchingPanel';
import { matchingAPI, needsAPI } from '../services/apiService';
import { formatNumber, humanize } from '../utils';

const MatchingPage = () => {
  const [openNeeds, setOpenNeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoMatching, setAutoMatching] = useState(false);
  const [selectedNeedId, setSelectedNeedId] = useState(null);

  const loadOpenNeeds = async () => {
    try {
      const response = await needsAPI.getAll({ status: 'open', limit: 50 });
      const nextNeeds = response.data.data || [];
      setOpenNeeds(nextNeeds);
      setSelectedNeedId((current) =>
        current && nextNeeds.some((need) => need._id === current) ? current : nextNeeds[0]?._id || null
      );
    } catch (error) {
      toast.error('Unable to load the assignment queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOpenNeeds();
  }, []);

  const handleAutoMatch = async () => {
    setAutoMatching(true);

    try {
      const response = await matchingAPI.runAuto();
      toast.success(`Auto-match completed with ${response.data.totalMatchesSuggested || 0} suggestions.`);
      loadOpenNeeds();
    } catch (error) {
      toast.error('Auto-match could not be completed.');
    } finally {
      setAutoMatching(false);
    }
  };

  const criticalCount = openNeeds.filter((need) => need.urgency === 'critical').length;
  const totalPeople = openNeeds.reduce((sum, need) => sum + (need.affectedCount || 0), 0);

  return (
    <div className="page-shell fade-in">
      <section className="hero-panel">
        <div className="hero-header">
          <div>
            <div className="eyebrow">Matching engine</div>
            <h2 style={{ fontSize: 30, marginBottom: 8 }}>Smarter assignment flow, now backed by the live API</h2>
            <p className="muted">
              Review ranked responders, batch-generate suggestions for urgent cases, and deploy teams from one screen.
            </p>
          </div>
          <div className="toolbar-group">
            <button type="button" className="btn btn-outline" onClick={loadOpenNeeds}>
              Refresh queue
            </button>
            <button type="button" className="btn btn-primary" onClick={handleAutoMatch} disabled={autoMatching}>
              {autoMatching ? 'Running auto-match...' : 'Run auto-match'}
            </button>
          </div>
        </div>

        <div className="summary-grid">
          <div className="metric-card">
            <div className="metric-label">Open needs</div>
            <div className="metric-value">{formatNumber(openNeeds.length)}</div>
            <div className="metric-note">Needs available for matching</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Critical queue</div>
            <div className="metric-value">{formatNumber(criticalCount)}</div>
            <div className="metric-note">Incidents that should be assigned first</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">People affected</div>
            <div className="metric-value">{formatNumber(totalPeople)}</div>
            <div className="metric-note">Current human impact inside the matching queue</div>
          </div>
        </div>
      </section>

      <div className="split-layout" style={{ gridTemplateColumns: '0.95fr 1.15fr' }}>
        <section className="queue-panel">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Queue</div>
              <h3>Assignment-ready incidents</h3>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <div className="icon">Sync</div>
              <p>Loading the assignment queue...</p>
            </div>
          ) : openNeeds.length > 0 ? (
            <div className="queue-list">
              {openNeeds.map((need) => (
                <button
                  key={need._id}
                  type="button"
                  className={`queue-item ${selectedNeedId === need._id ? 'active' : ''}`}
                  onClick={() => setSelectedNeedId(need._id)}
                >
                  <div className="incident-header">
                    <div>
                      <div className="incident-title">{need.title}</div>
                      <div className="incident-meta">
                        {humanize(need.category)} in {need.location?.city || 'Unknown city'}
                      </div>
                    </div>
                    <span className={`badge badge-${need.urgency}`}>{need.urgency}</span>
                  </div>
                  <div className="incident-description" style={{ marginTop: 10 }}>
                    Needs {need.volunteersRequired || 1} volunteers for {formatNumber(need.affectedCount || 0)} affected people.
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="icon">Clear</div>
              <p>No open incidents require matching right now.</p>
            </div>
          )}
        </section>

        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Workspace</div>
              <h3>Responder shortlist</h3>
            </div>
          </div>
          {selectedNeedId ? (
            <NeedMatchingPanel needId={selectedNeedId} onAssignSuccess={loadOpenNeeds} />
          ) : (
            <div className="empty-state">
              <div className="icon">AI</div>
              <p>Select an incident from the queue to calculate the best responder mix.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default MatchingPage;
