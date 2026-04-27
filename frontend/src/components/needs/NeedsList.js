import React, { useEffect, useState, useCallback } from 'react';
import { needsAPI } from '../../services/apiService';
import { UrgencyBadge, StatusBadge, Spinner, EmptyState, FilterBar, Pagination, Modal } from '../shared/UIComponents';
import NeedForm from './NeedForm';

const FILTER_OPTIONS = [
  { key: 'urgency', placeholder: 'All Urgencies', choices: ['critical','high','medium','low'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) })) },
  { key: 'category', placeholder: 'All Categories', choices: ['food_water','medical_health','shelter_housing','education','mental_health','disaster_relief','elderly_support','child_welfare','women_safety','employment'].map(v => ({ value: v, label: v.replace('_',' ') })) },
  { key: 'status', placeholder: 'Status', choices: [{ value:'open',label:'Open' },{ value:'assigned',label:'Assigned' },{ value:'in_progress',label:'In Progress' },{ value:'completed',label:'Completed' }] }
];

const NeedsList = ({ onSelectNeed }) => {
  const [needs, setNeeds] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: 'open' });
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const LIMIT = 15;

  const fetchNeeds = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await needsAPI.getAll({ ...filters, page, limit: LIMIT });
      setNeeds(data.data);
      setTotal(data.total);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filters, page]);

  useEffect(() => { fetchNeeds(); }, [fetchNeeds]);

  const handleFilterChange = (key, value) => {
    setFilters(f => ({ ...f, [key]: value }));
    setPage(1);
  };

  const handleCreated = (need) => {
    setShowForm(false);
    setNeeds(prev => [need, ...prev]);
    setTotal(t => t + 1);
  };

  return (
    <div className="needs-list fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <FilterBar filters={filters} onChange={handleFilterChange} options={FILTER_OPTIONS} />
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ Add Need</button>
      </div>

      {loading ? <Spinner /> : needs.length === 0 ? (
        <EmptyState icon="⚑" message="No needs found matching these filters" />
      ) : (
        <>
          <div className="table-wrapper card" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Urgency</th>
                  <th>Location</th>
                  <th>Affected</th>
                  <th>Volunteers</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {needs.map(need => (
                  <tr key={need._id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {need.title}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {new Date(need.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td><span style={{ fontSize: 12, textTransform: 'capitalize' }}>{need.category?.replace('_',' ')}</span></td>
                    <td><UrgencyBadge urgency={need.urgency} /></td>
                    <td>
                      <div style={{ fontSize: 12 }}>{need.location.area}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{need.location.city}</div>
                    </td>
                    <td><span style={{ fontWeight: 600 }}>{need.affectedCount}</span></td>
                    <td>
                      <div style={{ fontSize: 12 }}>
                        <span style={{ color: need.volunteersAssigned?.length >= need.volunteersRequired ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                          {need.volunteersAssigned?.length || 0}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>/{need.volunteersRequired}</span>
                      </div>
                    </td>
                    <td><StatusBadge status={need.status} /></td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => onSelectNeed?.(need)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} limit={LIMIT} onPage={setPage} />
        </>
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Report Community Need" width={600}>
        <NeedForm onSubmit={handleCreated} onCancel={() => setShowForm(false)} />
      </Modal>
    </div>
  );
};

export default NeedsList;
