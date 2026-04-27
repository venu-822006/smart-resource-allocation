import React, { useEffect } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, PointElement, LineElement, Tooltip, Legend, Filler
} from 'chart.js';
import { useAnalyticsStore } from '../../store';
import { StatCard, Spinner, ScoreBar } from '../shared/UIComponents';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Tooltip, Legend, Filler);

const URGENCY_COLORS = { critical: '#e63946', high: '#f4a261', medium: '#457b9d', low: '#2d9d6e' };

const CATEGORY_ICONS = {
  food_water: '💧', medical_health: '🏥', shelter_housing: '🏠', education: '📚',
  mental_health: '🧠', employment: '💼', disaster_relief: '🆘', elderly_support: '👴',
  child_welfare: '👶', women_safety: '🛡️'
};

// Helper function to format strings like "medical_health" to "Medical Health"
const formatLabel = (str) => {
  if (!str) return 'Unknown';
  return str.replace('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
};

const DashboardCharts = ({ city }) => {
  const { stats, byCategory, byUrgency, hotspots, skillGap, trends, loading, fetchDashboard } = useAnalyticsStore();

  useEffect(() => { 
    fetchDashboard(city); 
  }, [city, fetchDashboard]); // Added fetchDashboard to dependency array for React Hook rules

  if (loading) return <Spinner />;
  if (!stats) return null;

  // Doughnut — urgency distribution
  const urgencyData = {
    labels: (byUrgency || []).map(u => formatLabel(u._id)),
    datasets: [{
      data: (byUrgency || []).map(u => u.count),
      backgroundColor: (byUrgency || []).map(u => URGENCY_COLORS[u._id] || '#aaa'),
      borderWidth: 2, 
      borderColor: '#fff'
    }]
  };

  // Bar — categories (Now includes your custom emojis!)
  const categoryData = {
    labels: (byCategory || []).slice(0, 8).map(c => {
      const icon = CATEGORY_ICONS[c._id] || '🏷️';
      return `${icon} ${formatLabel(c._id)}`;
    }),
    datasets: [{
      label: 'Open Needs',
      data: (byCategory || []).slice(0, 8).map(c => c.count),
      backgroundColor: 'rgba(26,107,74,0.7)',
      borderRadius: 6
    }]
  };

  // Line — monthly trends
  const trendData = {
    labels: (trends || []).map(t => `${t._id?.year || 'YYYY'}-${String(t._id?.month || 1).padStart(2, '0')}`),
    datasets: [
      {
        label: 'New Needs',
        data: (trends || []).map(t => t.totalNeeds),
        borderColor: '#e63946', fill: true,
        backgroundColor: 'rgba(230,57,70,0.08)', tension: 0.4
      },
      {
        label: 'Resolved',
        data: (trends || []).map(t => t.resolvedNeeds),
        borderColor: '#2d9d6e', fill: true,
        backgroundColor: 'rgba(45,157,110,0.08)', tension: 0.4
      }
    ]
  };

  const chartOpts = {
    responsive: true, 
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { x: { grid: { display: false } }, y: { grid: { color: '#eaf2ec' } } }
  };

  return (
    <div className="dashboard-charts fade-in">
      
      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard label="Total Open Needs" value={stats.openNeeds} icon="⚑" color="var(--info)" />
        <StatCard label="Critical Needs" value={stats.criticalNeeds} icon="🔴" color="var(--danger)" />
        <StatCard label="Active Volunteers" value={stats.activeVolunteers} icon="◉" color="var(--primary)" />
        <StatCard label="Impact Score" value={`${stats.impactScore}%`} icon="▣" color="var(--accent)" sub={`${stats.completedMatches} tasks completed`} />
      </div>

      {/* Coverage alert */}
      {stats.volunteerShortage && (
        <div className="alert-banner" style={{ background: '#fdf0e3', border: '1px solid #f4a261', borderRadius: 10, padding: '10px 16px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 18 }}>⚠️</span>
          <div>
            <strong style={{ color: '#c77a1a', fontSize: 13 }}>Volunteer Shortage Detected</strong>
            <div style={{ fontSize: 12, color: '#a0622a' }}>
              Coverage rate: {stats.coverageRate}% — more volunteers needed in your area
            </div>
          </div>
        </div>
      )}

      {/* Charts row */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        {/* Urgency Doughnut */}
        <div className="card">
          <h3 className="chart-title">Needs by Urgency</h3>
          <div style={{ height: 200 }}>
            <Doughnut data={urgencyData} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }} />
          </div>
        </div>

        {/* Category Bar */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <h3 className="chart-title">Needs by Category</h3>
          <div style={{ height: 200 }}>
            <Bar data={categoryData} options={{ ...chartOpts, plugins: { legend: { display: false } } }} />
          </div>
        </div>
      </div>

      {/* Trends */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 className="chart-title">6-Month Trends</h3>
        <div style={{ height: 200 }}>
          <Line data={trendData} options={{ ...chartOpts, plugins: { legend: { display: true, position: 'top', labels: { font: { size: 11 } } } } }} />
        </div>
      </div>

      {/* Hotspots + Skill Gap */}
      <div className="grid-2">
        
        {/* Hotspot areas */}
        <div className="card">
          <h3 className="chart-title" style={{ marginBottom: 14 }}>🔥 Hotspot Areas</h3>
          {(hotspots || []).slice(0, 6).map((area, i) => (
            <div key={i} className="hotspot-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{area._id}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{area.city} · {area.needCount} needs</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                {area.criticalCount > 0 && <span className="badge badge-critical">{area.criticalCount} critical</span>}
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{area.totalAffected} affected</div>
              </div>
            </div>
          ))}
          {(!hotspots || hotspots.length === 0) && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No active hotspots right now.</p>}
        </div>

        {/* Skill gap */}
        <div className="card">
          <h3 className="chart-title" style={{ marginBottom: 14 }}>📊 Skill Gap Analysis</h3>
          {(skillGap || []).slice(0, 6).map((s, i) => {
            const skillIcon = CATEGORY_ICONS[s.skill] || '🛠️';
            return (
              <div key={i} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>
                    {skillIcon} {formatLabel(s.skill)}
                  </span>
                  <span style={{ fontSize: 11, color: s.gap > 0 ? 'var(--danger)' : 'var(--success)' }}>
                    {s.available}/{s.needed} covered
                  </span>
                </div>
                <ScoreBar score={s.coveragePercent || 0} color={(s.coveragePercent || 0) > 70 ? 'var(--success)' : (s.coveragePercent || 0) > 40 ? 'var(--warning)' : 'var(--danger)'} />
              </div>
            );
          })}
          {(!skillGap || skillGap.length === 0) && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No skill gaps identified.</p>}
        </div>
      </div>

      <style>{`
        .chart-title { font-size: 14px; font-weight: 700; color: var(--text-primary); margin-bottom: 12px; }
        .hotspot-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--border-light); transition: background 0.2s ease; }
        .hotspot-row:hover { background: rgba(0,0,0,0.02); }
        .hotspot-row:last-child { border: none; }
        .badge { padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; }
        .badge-critical { background: #fee2e2; color: #b91c1c; }
      `}</style>
    </div>
  );
};

export default DashboardCharts;