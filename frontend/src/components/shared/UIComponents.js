import React, { useState } from 'react';

// ─── Stat Card ────────────────────────────────────────────────────────────────
export const StatCard = ({ label, value, icon, color = 'var(--primary)', delta, sub, loading }) => {
  if (loading) return (
    <div className="card">
      <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 32, width: '40%', marginBottom: 8 }} />
      <div className="skeleton" style={{ height: 12, width: '80%' }} />
    </div>
  );
  return (
    <div className="card stat-card fade-in" style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, right: 0, width: 80, height: 80, borderRadius: '0 0 0 80px', background: `${color}10` }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color }}>
          {icon}
        </div>
        {delta !== undefined && (
          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4, background: delta >= 0 ? 'var(--success-light)' : 'var(--danger-light)', color: delta >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="stat-number" style={{ color: 'var(--text-primary)' }}>{value ?? '—'}</div>
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  );
};

// ─── Urgency Badge ────────────────────────────────────────────────────────────
export const UrgencyBadge = ({ urgency }) => {
  const dots = { critical: '🔴', high: '🟠', medium: '🔵', low: '🟢' };
  return <span className={`badge badge-${urgency}`}>{dots[urgency]} {urgency}</span>;
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
export const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`}>{status?.replace('_', ' ')}</span>
);

// ─── Role Badge ───────────────────────────────────────────────────────────────
const ROLE_BADGE_COLORS = {
  admin: 'badge-critical', coordinator: 'badge-open', field_supervisor: 'badge-purple',
  team_leader: 'badge-medium', data_analyst: 'badge-low', ngo_partner: 'badge-high', volunteer: 'badge-inactive'
};
export const RoleBadge = ({ role }) => (
  <span className={`badge ${ROLE_BADGE_COLORS[role] || 'badge-inactive'}`}>{role?.replace('_', ' ')}</span>
);

// ─── Score Bar ────────────────────────────────────────────────────────────────
export const ScoreBar = ({ score, max = 100, color, showLabel = false }) => {
  const pct = Math.round((Math.min(score, max) / max) * 100);
  const c = color || (pct > 70 ? 'var(--success)' : pct > 40 ? 'var(--warning)' : 'var(--danger)');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div className="score-bar" style={{ flex: 1 }}>
        <div className="score-bar-fill" style={{ width: `${pct}%`, background: c }} />
      </div>
      {showLabel && <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', minWidth: 28 }}>{score}</span>}
    </div>
  );
};

// ─── Spinner ──────────────────────────────────────────────────────────────────
export const Spinner = ({ size = 22, center = true }) => (
  <div style={center ? { display: 'flex', justifyContent: 'center', padding: 40 } : {}}>
    <div style={{ width: size, height: size, border: '2.5px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
  </div>
);

// ─── Empty State ──────────────────────────────────────────────────────────────
export const EmptyState = ({ icon = '📭', message = 'No data found', sub, action }) => (
  <div className="empty-state">
    <div className="icon">{icon}</div>
    <p style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{message}</p>
    {sub && <p style={{ fontSize: 12, marginTop: 4 }}>{sub}</p>}
    {action && <div style={{ marginTop: 16 }}>{action}</div>}
  </div>
);

// ─── Modal ────────────────────────────────────────────────────────────────────
export const Modal = ({ open, onClose, title, children, width = 520, footer }) => {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: 20, backdropFilter: 'blur(2px)' }} onClick={onClose}>
      <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: width, boxShadow: 'var(--shadow-lg)', animation: 'fadeIn 0.2s ease', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border-light)', flexShrink: 0 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-muted)', padding: '2px 6px', lineHeight: 1 }}>✕</button>
        </div>
        <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1 }}>{children}</div>
        {footer && <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-light)', flexShrink: 0 }}>{footer}</div>}
      </div>
    </div>
  );
};

// ─── Confirm Dialog ───────────────────────────────────────────────────────────
export const ConfirmDialog = ({ open, title, message, onConfirm, onCancel, danger = true }) => (
  <Modal open={open} onClose={onCancel} title={title} width={400}>
    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18, lineHeight: 1.6 }}>{message}</p>
    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
      <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>Confirm</button>
    </div>
  </Modal>
);

// ─── Filter Bar ───────────────────────────────────────────────────────────────
export const FilterBar = ({ filters, onChange, options, onSearch, searchKey = 'q' }) => (
  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
    {onSearch && (
      <div className="search-wrap" style={{ flex: '1 1 200px', minWidth: 160 }}>
        <span className="search-icon">🔍</span>
        <input value={filters[searchKey] || ''} onChange={e => onChange(searchKey, e.target.value)} placeholder="Search…" style={{ paddingLeft: 32 }} />
      </div>
    )}
    {options.map(opt => (
      <select key={opt.key} value={filters[opt.key] || ''} onChange={e => onChange(opt.key, e.target.value)} style={{ minWidth: 130, flex: '0 0 auto' }}>
        <option value="">{opt.placeholder}</option>
        {opt.choices.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
    ))}
  </div>
);

// ─── Pagination ───────────────────────────────────────────────────────────────
export const Pagination = ({ page, total, limit, onPage }) => {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between', alignItems: 'center', marginTop: 14, padding: '0 2px' }}>
      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Showing {from}–{to} of {total}</span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => onPage(1)} disabled={page === 1}>«</button>
        <button className="btn btn-ghost btn-sm" onClick={() => onPage(page - 1)} disabled={page === 1}>‹</button>
        {Array.from({ length: Math.min(5, pages) }, (_, i) => {
          const p = Math.max(1, Math.min(pages - 4, page - 2)) + i;
          return (
            <button key={p} className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-ghost'}`} onClick={() => onPage(p)}>{p}</button>
          );
        })}
        <button className="btn btn-ghost btn-sm" onClick={() => onPage(page + 1)} disabled={page === pages}>›</button>
        <button className="btn btn-ghost btn-sm" onClick={() => onPage(pages)} disabled={page === pages}>»</button>
      </div>
    </div>
  );
};

// ─── Toast Notification ───────────────────────────────────────────────────────
export const useToast = () => {
  const [toasts, setToasts] = useState([]);
  const show = (message, type = 'info', duration = 3500) => {
    const id = Date.now();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), duration);
  };
  const ToastContainer = () => (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} className="fade-in" style={{ padding: '10px 16px', borderRadius: 'var(--radius)', background: t.type === 'error' ? 'var(--danger)' : t.type === 'success' ? 'var(--success)' : 'var(--primary)', color: '#fff', fontSize: 13, fontWeight: 500, boxShadow: 'var(--shadow-lg)', maxWidth: 320 }}>
          {t.message}
        </div>
      ))}
    </div>
  );
  return { show, ToastContainer };
};

// ─── Progress Ring ────────────────────────────────────────────────────────────
export const ProgressRing = ({ score, size = 56, stroke = 4, color = 'var(--primary)' }) => {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} className="progress-ring">
        <circle className="progress-ring-bg" cx={size/2} cy={size/2} r={r} strokeWidth={stroke} />
        <circle className="progress-ring-fill" cx={size/2} cy={size/2} r={r} strokeWidth={stroke} stroke={color} strokeDasharray={circ} strokeDashoffset={offset} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>
        {score}%
      </div>
    </div>
  );
};

// ─── Tabs ─────────────────────────────────────────────────────────────────────
export const Tabs = ({ tabs, active, onChange }) => (
  <div className="tab-bar">
    {tabs.map(t => (
      <div key={t.key} className={`tab-item ${active === t.key ? 'active' : ''}`} onClick={() => onChange(t.key)}>
        {t.icon && <span style={{ marginRight: 5 }}>{t.icon}</span>}
        {t.label}
        {t.count !== undefined && (
          <span style={{ marginLeft: 6, padding: '1px 6px', borderRadius: 10, background: active === t.key ? 'rgba(29,78,216,0.12)' : 'var(--border-light)', fontSize: 11, fontWeight: 600 }}>
            {t.count}
          </span>
        )}
      </div>
    ))}
  </div>
);

// ─── Data Table ───────────────────────────────────────────────────────────────
export const DataTable = ({ columns, data, loading, emptyMessage = 'No data found', onRowClick }) => {
  if (loading) return (
    <div className="card card-flat" style={{ padding: 0 }}>
      {[...Array(5)].map((_, i) => (
        <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 16px', borderBottom: '1px solid var(--border-light)' }}>
          {columns.map(c => <div key={c.key} className="skeleton" style={{ height: 14, flex: 1 }} />)}
        </div>
      ))}
    </div>
  );
  if (!data?.length) return <EmptyState message={emptyMessage} />;
  return (
    <div className="table-wrapper card card-flat" style={{ padding: 0 }}>
      <table>
        <thead>
          <tr>{columns.map(c => <th key={c.key} style={c.style}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={row._id || i} onClick={() => onRowClick?.(row)} style={onRowClick ? { cursor: 'pointer' } : {}}>
              {columns.map(c => <td key={c.key} style={c.style}>{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};