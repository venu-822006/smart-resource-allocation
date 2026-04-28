import React, { useEffect, useState } from 'react';
import { reportAPI } from '../services/apiService';
import { formatNumber, humanize } from '../utils';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const ReportsPage = () => {
  const [impactReport, setImpactReport] = useState(null);
  const [volunteerPerformance, setVolunteerPerformance] = useState([]);
  const [unresolvedNeeds, setUnresolvedNeeds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const [impact, performance, unresolved] = await Promise.allSettled([
          reportAPI.getImpact(),
          reportAPI.getVolunteerPerformance(),
          reportAPI.getUnresolved(),
        ]);

        if (impact.status === 'fulfilled') setImpactReport(impact.value.data.data);
        if (performance.status === 'fulfilled') setVolunteerPerformance(performance.value.data.data);
        if (unresolved.status === 'fulfilled') setUnresolvedNeeds(unresolved.value.data.data);
      } catch (error) {
        toast.error('Failed to load reports.');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const handleExportImpact = async () => {
    try {
      const response = await fetch('/api/reports/export/impact?format=pdf', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'impact-report.pdf';
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success('Impact report exported.');
    } catch (error) {
      toast.error('Failed to export report.');
    }
  };

  if (loading) {
    return (
      <div className="page-shell fade-in">
        <section className="hero-panel">
          <div className="page-header">
            <div>
              <div className="eyebrow">Reports</div>
              <h1>Loading report data</h1>
              <p>Generating comprehensive response analytics.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell fade-in">
      <section className="hero-panel">
        <div className="hero-header">
          <div>
            <div className="eyebrow">Response Analytics</div>
            <h2>Comprehensive reports</h2>
            <p>Detailed insights into disaster response effectiveness and volunteer performance.</p>
          </div>
          <div className="toolbar-group">
            <button type="button" className="btn btn-primary" onClick={handleExportImpact}>
              Export Impact Report
            </button>
          </div>
        </div>
      </section>

      <div className="split-layout">
        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Impact Summary</div>
              <h3>Overall response effectiveness</h3>
            </div>
          </div>
          {impactReport ? (
            <div className="metric-grid">
              <div className="metric-card">
                <div className="metric-label">Tasks completed</div>
                <div className="metric-value">{formatNumber(impactReport.totalTasksCompleted || 0)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">People helped</div>
                <div className="metric-value">{formatNumber(impactReport.totalPeopleHelped || 0)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Volunteer hours</div>
                <div className="metric-value">{formatNumber(impactReport.totalVolunteerHours || 0)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Avg per task</div>
                <div className="metric-value">{formatNumber(impactReport.avgPeoplePerTask || 0)}</div>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="icon">Report</div>
              <p>No impact data available yet.</p>
            </div>
          )}
        </section>

        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Category Breakdown</div>
              <h3>Impact by disaster type</h3>
            </div>
          </div>
          {impactReport?.byCategory && Object.keys(impactReport.byCategory).length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={Object.entries(impactReport.byCategory).map(([category, count]) => ({ category: humanize(category), count }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(59, 130, 246, 0.14)" />
                <XAxis dataKey="category" tick={{ fill: '#43516e', fontSize: 11 }} />
                <YAxis tick={{ fill: '#43516e', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <div className="icon">Chart</div>
              <p>Category breakdown will appear with completed tasks.</p>
            </div>
          )}
        </section>
      </div>

      <div className="split-layout">
        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Top Performers</div>
              <h3>Volunteer performance rankings</h3>
            </div>
          </div>
          <div className="insight-list">
            {volunteerPerformance.length > 0 ? (
              volunteerPerformance.slice(0, 10).map((volunteer, index) => (
                <div className="activity-item card" key={volunteer._id} style={{ padding: 16 }}>
                  <div className="incident-header">
                    <div>
                      <strong>{volunteer.name}</strong>
                      <div className="muted">{volunteer.location?.city || 'Unknown city'}</div>
                    </div>
                    <span className="badge badge-high">#{index + 1}</span>
                  </div>
                  <div className="muted" style={{ marginTop: 10 }}>
                    {volunteer.performance?.tasksCompleted || 0} tasks completed, {volunteer.skills?.join(', ') || 'No skills listed'}
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <div className="icon">Star</div>
                <p>Performance data will appear as volunteers complete tasks.</p>
              </div>
            )}
          </div>
        </section>

        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Unresolved Needs</div>
              <h3>Needs requiring attention</h3>
            </div>
          </div>
          <div className="insight-list">
            {unresolvedNeeds.length > 0 ? (
              unresolvedNeeds.slice(0, 10).map((need) => (
                <div className="activity-item card" key={need._id} style={{ padding: 16 }}>
                  <div className="incident-header">
                    <div>
                      <strong>{need.title}</strong>
                      <div className="muted">{need.location?.city || 'Unknown city'}</div>
                    </div>
                    <span className={`badge badge-${need.urgency}`}>{need.urgency}</span>
                  </div>
                  <div className="muted" style={{ marginTop: 10 }}>
                    Open for {Math.floor((Date.now() - new Date(need.createdAt)) / (1000 * 60 * 60 * 24))} days
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <div className="icon">Check</div>
                <p>All needs are being addressed promptly.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ReportsPage;