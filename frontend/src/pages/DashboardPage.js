import React, { useEffect, useState } from 'react';
import OnboardingWizard from '../components/shared/OnboardingWizard';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { analyticsAPI, needsAPI, volunteerAPI, reportAPI } from '../services/apiService';
import { useAuthStore } from '../store';
import { formatNumber, humanize } from '../utils';
import NeedMatchingPanel from '../components/volunteers/NeedMatchingPanel';
import CrisisMap from '../components/volunteers/CrisisMap';

const PIE_COLORS = ['#0f4dd8', '#38bdf8', '#f59e0b', '#ef4444', '#10b981'];

const DashboardPage = () => {
  const { user } = useAuthStore();
  const [dashboard, setDashboard] = useState(null);
  const [openNeeds, setOpenNeeds] = useState([]);
  const [selectedNeedId, setSelectedNeedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [coordinatorStatus, setCoordinatorStatus] = useState('active');
  const [impactReport, setImpactReport] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(
  () => !localStorage.getItem('onboardingComplete')
);
  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      const city = user?.location?.city;
      const [dashboardResult, needsResult, reportResult] = await Promise.allSettled([
        analyticsAPI.getDashboard(city),
        needsAPI.getAll({ status: 'open', limit: 6, city }),
        reportAPI.getImpact({ city }),
      ]);

      if (dashboardResult.status === 'rejected' && needsResult.status === 'rejected') {
        throw dashboardResult.reason || needsResult.reason;
      }

      const nextDashboard =
        dashboardResult.status === 'fulfilled'
          ? dashboardResult.value.data.data
          : { stats: {}, hotspots: [], skillGap: [], byCategory: [], byUrgency: [], trends: [] };

      const nextNeeds =
        needsResult.status === 'fulfilled'
          ? needsResult.value.data.data || []
          : [];

      const nextReport =
        reportResult.status === 'fulfilled'
          ? reportResult.value.data.data
          : null;

      setDashboard(nextDashboard);
      setOpenNeeds(nextNeeds);
      setImpactReport(nextReport);
      setCoordinatorStatus(user?.status || 'active');
      setSelectedNeedId((current) =>
        current && nextNeeds.some((need) => need._id === current) ? current : nextNeeds[0]?._id || null
      );

      if (!silent) {
        if (dashboardResult.status === 'rejected') {
          toast.error('Analytics data is temporarily unavailable, but the live queue still loaded.');
        } else if (needsResult.status === 'rejected') {
          toast.error('The dashboard loaded, but the live incident queue could not be refreshed.');
        }
      }
    } catch (error) {
      if (!silent) {
        toast.error('Failed to refresh dashboard intelligence.');
      }
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => fetchDashboardData(true), 30000);
    return () => clearInterval(timer);
  }, [user?.location?.city, user?.status]);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      stats: dashboard?.stats || {},
      hotspots: dashboard?.hotspots || [],
      skillGap: dashboard?.skillGap || [],
      openNeeds,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'smartvcs-blue-command-center.json';
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success('Operational snapshot exported.');
  };

  const handleStatusChange = async (event) => {
    const nextStatus = event.target.value;
    setCoordinatorStatus(nextStatus);

    try {
      await volunteerAPI.updateStatus(user?._id || user?.id || localStorage.getItem('userId'), nextStatus);
      toast.success(`Shift status updated to ${nextStatus}.`);
    } catch (error) {
      toast.error('Unable to update your shift status right now.');
    }
  };

  const handleExportReport = async () => {
    try {
      const city = user?.location?.city;
      const response = await fetch(`${process.env.REACT_APP_API_URL || '/api'}/reports/impact/export?format=pdf${city ? `&city=${city}` : ''}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `impact-report-${city || 'all'}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success('Impact report exported.');
    } catch (error) {
      toast.error('Failed to export report.');
    }
  };

  const trendData = (dashboard?.trends || []).map((item) => ({
    label: `${item._id.month}/${String(item._id.year).slice(-2)}`,
    totalNeeds: item.totalNeeds,
    resolvedNeeds: item.resolvedNeeds,
  }));

  if (loading) {
    return (
      <div className="page-shell fade-in">
        <section className="hero-panel">
          <div className="page-header">
            <div>
              <div className="eyebrow">Loading</div>
              <h1>Pulling live operations data</h1>
              <p>The command center is syncing analytics, queue health, and assignment signals.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const stats = dashboard?.stats || {};
  const hotspots = dashboard?.hotspots || [];
  const skillGap = dashboard?.skillGap || [];
  const categoryBreakdown = dashboard?.byCategory || [];
  const urgencyBreakdown = dashboard?.byUrgency || [];

  return (
    <div className="page-shell fade-in">
      {showOnboarding && <OnboardingWizard onComplete={() => setShowOnboarding(false)} />}-
      <section className="hero-panel">
        <div className="hero-header">
          <div>
            <div className="eyebrow">Mission Pulse</div>
            <h2 style={{ fontSize: 30, marginBottom: 8 }}>Blue command center is live</h2>
            <p className="muted">
              Coverage is {stats.coverageRate || 0}% with {stats.activeVolunteers || 0} active responders and{' '}
              {stats.openNeeds || 0} open incidents.
            </p>
          </div>

          <div className="toolbar-group">
            <select className="filter-select" value={coordinatorStatus} onChange={handleStatusChange}>
              <option value="active">On duty</option>
              <option value="deployed">In field</option>
              <option value="on leave">On leave</option>
              <option value="inactive">Offline</option>
            </select>
            <button type="button" className="btn btn-outline" onClick={handleExport}>
              Export snapshot
            </button>
            <button type="button" className="btn btn-primary" onClick={handleRefresh} disabled={refreshing}>
              {refreshing ? 'Refreshing...' : 'Refresh data'}
            </button>
          </div>
        </div>

        <div className="metric-grid">
          <div className="metric-card">
            <div className="metric-label">Open incidents</div>
            <div className="metric-value">{formatNumber(stats.openNeeds || 0)}</div>
            <div className="metric-note">Live queue requiring action</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Critical needs</div>
            <div className="metric-value">{formatNumber(stats.criticalNeeds || 0)}</div>
            <div className="metric-note">Immediate escalation watchlist</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Coverage rate</div>
            <div className="metric-value">{formatNumber(stats.coverageRate || 0)}%</div>
            <div className="metric-note">Volunteer supply against open demand</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Impact score</div>
            <div className="metric-value">{formatNumber(stats.impactScore || 0)}</div>
            <div className="metric-note">Completion performance across assignments</div>
          </div>
        </div>
      </section>

      <div className="split-layout">
        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Analytics</div>
              <h3>Demand and resolution trend</h3>
            </div>
            <span className="status-indicator">Auto sync</span>
          </div>

          <div className="list-grid">
            <div className="detail-card">
              <h4 style={{ marginBottom: 14 }}>Demand over time</h4>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="needsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f4dd8" stopOpacity={0.7} />
                      <stop offset="95%" stopColor="#0f4dd8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(59, 130, 246, 0.14)" />
                  <XAxis dataKey="label" tick={{ fill: '#43516e', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#43516e', fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="totalNeeds" stroke="#0f4dd8" fill="url(#needsGradient)" strokeWidth={3} />
                  <Area type="monotone" dataKey="resolvedNeeds" stroke="#10b981" fillOpacity={0} strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="detail-card">
              <h4 style={{ marginBottom: 14 }}>Current urgency split</h4>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={urgencyBreakdown}
                    dataKey="count"
                    nameKey="_id"
                    innerRadius={54}
                    outerRadius={84}
                    paddingAngle={4}
                  >
                    {urgencyBreakdown.map((entry, index) => (
                      <Cell key={entry._id} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [value, humanize(name)]} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="detail-card">
              <h4 style={{ marginBottom: 14 }}>Category pressure</h4>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(59, 130, 246, 0.14)" />
                  <XAxis dataKey="_id" tickFormatter={humanize} tick={{ fill: '#43516e', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#43516e', fontSize: 12 }} />
                  <Tooltip formatter={(value, name) => [value, humanize(name)]} labelFormatter={humanize} />
                  <Bar dataKey="count" fill="#38bdf8" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <div className="stack">
          <section className="section-card">
            <div className="panel-header" style={{ marginBottom: 16 }}>
              <div>
                <div className="eyebrow">Hotspots</div>
                <h3>Areas under the most pressure</h3>
              </div>
            </div>
            <div className="insight-list">
              {hotspots.length > 0 ? (
                hotspots.slice(0, 5).map((spot) => (
                  <div className="activity-item card" key={`${spot.city}-${spot._id}`} style={{ padding: 16 }}>
                    <div className="incident-header">
                      <div>
                        <strong>{spot._id || 'Unspecified area'}</strong>
                        <div className="muted">{spot.city || 'Unknown city'}</div>
                      </div>
                      <span className="badge badge-high">{spot.needCount} needs</span>
                    </div>
                    <div className="muted" style={{ marginTop: 10 }}>
                      {spot.criticalCount} critical incidents affecting {formatNumber(spot.totalAffected || 0)} people.
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <div className="icon">Map</div>
                  <p>Hotspot analytics will appear once open incidents are available.</p>
                </div>
              )}
            </div>
          </section>

          <section className="section-card">
            <div className="panel-header" style={{ marginBottom: 16 }}>
              <div>
                <div className="eyebrow">Skill gap</div>
                <h3>Capabilities to reinforce next</h3>
              </div>
            </div>
            <div className="stack">
              {skillGap.length > 0 ? (
                skillGap.slice(0, 5).map((item) => (
                  <div key={item.skill}>
                    <div className="incident-header" style={{ marginBottom: 8 }}>
                      <strong>{humanize(item.skill)}</strong>
                      <span className="muted">{item.available}/{item.needed} available</span>
                    </div>
                    <div className="score-bar">
                      <div
                        className="score-bar-fill"
                        style={{ width: `${Math.max(8, item.coveragePercent || 0)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <div className="icon">Gap</div>
                  <p>Skill gap data will appear when incidents include required skills.</p>
                </div>
              )}
            </div>
          </section>

          <section className="section-card">
            <div className="panel-header" style={{ marginBottom: 16 }}>
              <div>
                <div className="eyebrow">Impact reports</div>
                <h3>Response effectiveness summary</h3>
              </div>
              <button type="button" className="btn btn-outline" onClick={handleExportReport}>
                Export PDF
              </button>
            </div>
            {impactReport ? (
              <div className="stack">
                <div className="metric-grid" style={{ marginBottom: 16 }}>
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
                <div className="detail-card">
                  <h4 style={{ marginBottom: 14 }}>Impact by category</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={Object.entries(impactReport.byCategory || {}).map(([category, count]) => ({ category: humanize(category), count }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(59, 130, 246, 0.14)" />
                      <XAxis dataKey="category" tick={{ fill: '#43516e', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#43516e', fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#10b981" radius={[10, 10, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <div className="icon">Report</div>
                <p>Impact report data will appear once response activities are completed.</p>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="split-layout">
        <section className="queue-panel">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Coordination queue</div>
              <h3>Needs ready for assignment</h3>
            </div>
            <span className="badge badge-open">{openNeeds.length} open</span>
          </div>

          <div className="queue-list">
            {openNeeds.length > 0 ? (
              openNeeds.map((need) => {
                const assignedCount = need.volunteersAssigned?.length || 0;
                return (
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
                      {formatNumber(need.affectedCount || 0)} people affected, {assignedCount}/{need.volunteersRequired || 1}{' '}
                      responders assigned.
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="empty-state">
                <div className="icon">Clear</div>
                <p>No open incidents are waiting in the queue right now.</p>
              </div>
            )}
          </div>
        </section>

        <section className="section-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <div className="eyebrow">Assignment workspace</div>
              <h3>Recommended response team</h3>
            </div>
          </div>
          {selectedNeedId ? (
            <NeedMatchingPanel needId={selectedNeedId} onAssignSuccess={() => fetchDashboardData(true)} />
          ) : (
            <div className="empty-state">
              <div className="icon">AI</div>
              <p>Select a need from the coordination queue to open the matching workspace.</p>
            </div>
          )}
        </section>
      </div>

      <section className="section-card">
        <div className="panel-header" style={{ marginBottom: 16 }}>
          <div>
            <div className="eyebrow">Field map</div>
            <h3>Visual incident footprint</h3>
          </div>
        </div>
        <CrisisMap needs={openNeeds} />
      </section>
    </div>
  );
};

export default DashboardPage;
