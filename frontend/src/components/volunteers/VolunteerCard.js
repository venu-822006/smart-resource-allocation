import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { volunteerAPI } from '../../services/apiService';
import { humanize } from '../../utils';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', className: 'badge-active' },
  { value: 'deployed', label: 'Deploy', className: 'badge-deployed' },
  { value: 'on leave', label: 'Leave', className: 'badge-inactive' },
  { value: 'inactive', label: 'Pause', className: 'badge-inactive' },
];

const VolunteerCard = ({ volunteer, onUpdate }) => {
  const [isUpdating, setIsUpdating] = useState(false);

  if (!volunteer) return null;

  const handleStatusChange = async (newStatus) => {
    if (volunteer.status === newStatus) return;

    setIsUpdating(true);

    try {
      await volunteerAPI.updateStatus(volunteer._id, newStatus);
      toast.success(`${volunteer.name} is now marked as ${newStatus}.`);
      onUpdate?.();
    } catch (error) {
      toast.error('Unable to update this volunteer status.');
    } finally {
      setIsUpdating(false);
    }
  };

  const skills = Array.isArray(volunteer.skills) ? volunteer.skills.slice(0, 4) : [];

  return (
    <article className="incident-card">
      <div className="incident-header">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 18,
              background: 'linear-gradient(135deg, rgba(15, 77, 216, 0.18), rgba(56, 189, 248, 0.24))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 18,
              color: '#0f4dd8',
            }}
          >
            {volunteer.name?.charAt(0)?.toUpperCase() || 'V'}
          </div>
          <div>
            <div className="incident-title">{volunteer.name}</div>
            <div className="incident-meta">
              {humanize(volunteer.role)} in {volunteer.location?.city || 'Unknown city'}
            </div>
          </div>
        </div>
        <span className={`badge ${volunteer.status === 'deployed' ? 'badge-deployed' : volunteer.status === 'active' ? 'badge-active' : 'badge-inactive'}`}>
          {volunteer.status}
        </span>
      </div>

      <div className="summary-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div>
          <div className="metric-label">Reliability</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{volunteer.performance?.reliabilityScore || 0}</div>
        </div>
        <div>
          <div className="metric-label">Tasks</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{volunteer.performance?.tasksCompleted || 0}</div>
        </div>
        <div>
          <div className="metric-label">Hours</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{volunteer.performance?.hoursContributed || 0}</div>
        </div>
      </div>

      <div>
        <div className="metric-label" style={{ marginBottom: 10 }}>Skills</div>
        <div className="toolbar-group">
          {skills.length > 0 ? (
            skills.map((skill) => (
              <span className="badge badge-open" key={`${volunteer._id}-${skill.category}`}>
                {humanize(skill.category)}
              </span>
            ))
          ) : (
            <span className="muted">No tagged skills yet</span>
          )}
        </div>
      </div>

      <div className="toolbar-group">
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`btn btn-sm ${volunteer.status === option.value ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => handleStatusChange(option.value)}
            disabled={isUpdating}
          >
            {option.label}
          </button>
        ))}
      </div>
    </article>
  );
};

export default VolunteerCard;
