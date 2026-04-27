import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import VolunteerCard from '../components/volunteers/VolunteerCard';
import { volunteerAPI } from '../services/apiService';
import { formatNumber } from '../utils';

const VolunteersPage = () => {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('reliability');
  const [searchTerm, setSearchTerm] = useState('');

  const loadVolunteers = async () => {
    try {
      const response = await volunteerAPI.getAll({ limit: 100 });
      setVolunteers(response.data.data || []);
    } catch (error) {
      toast.error('Unable to load volunteer readiness data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVolunteers();
  }, []);

  const cities = Array.from(new Set(volunteers.map((volunteer) => volunteer.location?.city).filter(Boolean)));

  const filteredVolunteers = [...volunteers]
    .filter((volunteer) => (statusFilter === 'all' ? true : volunteer.status === statusFilter))
    .filter((volunteer) => (cityFilter === 'all' ? true : volunteer.location?.city === cityFilter))
    .filter((volunteer) => {
      const search = searchTerm.toLowerCase();
      return (
        volunteer.name?.toLowerCase().includes(search) ||
        volunteer.location?.city?.toLowerCase().includes(search)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'tasks') {
        return (b.performance?.tasksCompleted || 0) - (a.performance?.tasksCompleted || 0);
      }
      if (sortBy === 'hours') {
        return (b.performance?.hoursContributed || 0) - (a.performance?.hoursContributed || 0);
      }
      return (b.performance?.reliabilityScore || 0) - (a.performance?.reliabilityScore || 0);
    });

  const activeCount = volunteers.filter((volunteer) => volunteer.status === 'active').length;
  const deployedCount = volunteers.filter((volunteer) => volunteer.status === 'deployed').length;
  const avgReliability = volunteers.length
    ? Math.round(
        volunteers.reduce((sum, volunteer) => sum + (volunteer.performance?.reliabilityScore || 0), 0) / volunteers.length
      )
    : 0;

  return (
    <div className="page-shell fade-in">
      <section className="hero-panel">
        <div className="hero-header">
          <div>
            <div className="eyebrow">Response network</div>
            <h2 style={{ fontSize: 30, marginBottom: 8 }}>Volunteer readiness at a glance</h2>
            <p className="muted">
              Track who is ready, who is already deployed, and where capability coverage needs reinforcement.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => toast.success('Registration flow can be added next.')}>
            Add personnel
          </button>
        </div>

        <div className="summary-grid">
          <div className="metric-card">
            <div className="metric-label">Active responders</div>
            <div className="metric-value">{formatNumber(activeCount)}</div>
            <div className="metric-note">Available for new assignments</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">In field</div>
            <div className="metric-value">{formatNumber(deployedCount)}</div>
            <div className="metric-note">Currently serving active needs</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Avg reliability</div>
            <div className="metric-value">{formatNumber(avgReliability)}</div>
            <div className="metric-note">Network confidence score</div>
          </div>
        </div>
      </section>

      <section className="toolbar">
        <div className="toolbar-group">
          <label className="search-field">
            <span>Find</span>
            <input
              type="text"
              placeholder="Search by volunteer or city"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
        </div>

        <div className="toolbar-group">
          <select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="deployed">Deployed</option>
            <option value="on leave">On leave</option>
            <option value="inactive">Inactive</option>
          </select>
          <select className="filter-select" value={cityFilter} onChange={(event) => setCityFilter(event.target.value)}>
            <option value="all">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <select className="filter-select" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="reliability">Sort by reliability</option>
            <option value="tasks">Sort by tasks completed</option>
            <option value="hours">Sort by hours contributed</option>
          </select>
        </div>
      </section>

      {loading ? (
        <section className="hero-panel">
          <div className="empty-state">
            <div className="icon">Sync</div>
            <p>Loading volunteer readiness board...</p>
          </div>
        </section>
      ) : (
        <section className="list-grid">
          {filteredVolunteers.length > 0 ? (
            filteredVolunteers.map((volunteer) => (
              <VolunteerCard key={volunteer._id} volunteer={volunteer} onUpdate={loadVolunteers} />
            ))
          ) : (
            <section className="hero-panel" style={{ gridColumn: '1 / -1' }}>
              <div className="empty-state">
                <div className="icon">Quiet</div>
                <p>No volunteers match the current filters.</p>
              </div>
            </section>
          )}
        </section>
      )}
    </div>
  );
};

export default VolunteersPage;