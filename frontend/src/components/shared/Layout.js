import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store';
import { useLiveAlerts } from '../../hooks';
import { joinCityRoom } from '../../services/socketService';
import { formatDateTime } from '../../utils';
import './Layout.css';

const ALERT_STORAGE_KEY = 'smartvcs.alerts.v3';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: 'DB', caption: 'Mission overview' },
  { path: '/needs', label: 'Needs', icon: 'ND', caption: 'Active incidents' },
  { path: '/volunteers', label: 'Volunteers', icon: 'VL', caption: 'Readiness network' },
  { path: '/matching', label: 'Matching', icon: 'AI', caption: 'Assignment engine' },
  { path: '/surveys', label: 'Surveys', icon: 'SV', caption: 'Field intake' },
  { path: '/reports', label: 'Reports', icon: 'RP', caption: 'Impact analytics' },
];

const PAGE_META = {
  '/dashboard': {
    title: 'Blue Command Center',
    description: 'Monitor live pressure points, coverage health, and volunteer readiness from a single operational view.',
  },
  '/needs': {
    title: 'Incident Operations',
    description: 'Track demand, launch response plans, and keep urgent community needs moving without bottlenecks.',
  },
  '/volunteers': {
    title: 'Volunteer Readiness',
    description: 'Manage field capacity, status changes, and capability coverage across the responder network.',
  },
  '/matching': {
    title: 'Assignment Intelligence',
    description: 'Review ranked responders, run auto-match, and deploy teams with confidence.',
  },
  '/surveys': {
    title: 'Survey Intake',
    description: 'Turn field observations into structured operational signals that the response team can act on.',
  },
  '/reports': {
    title: 'Impact & Reporting',
    description: 'Measure delivery, unresolved demand, and volunteer performance with executive-ready summaries.',
  },
};

const readStoredAlerts = () => {
  try {
    const raw = localStorage.getItem(ALERT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const mapAlertType = (eventType) => {
  if (eventType === 'critical:need') return 'critical';
  if (eventType === 'match:suggested') return 'matching';
  return 'system';
};

const mapAlertTitle = (alert, eventType) => {
  if (eventType === 'critical:need') return alert.title || 'Critical need detected';
  if (eventType === 'match:suggested') return alert.needTitle || 'New match suggestion';
  return alert.title || alert.type || 'Dashboard update';
};

const mapAlertDescription = (alert, eventType) => {
  if (eventType === 'critical:need') {
    return `${alert.area || 'Unknown area'} needs immediate attention.`;
  }

  if (eventType === 'match:suggested') {
    return `A responder recommendation scored ${alert.matchScore || 0}% for review.`;
  }

  return alert.message || `A ${alert.type || 'system'} update was received.`;
};

const Layout = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState(readStoredAlerts);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showAlerts, setShowAlerts] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [alertFilter, setAlertFilter] = useState('all');

  useLiveAlerts((alert, eventType) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: mapAlertType(eventType),
      title: mapAlertTitle(alert, eventType),
      description: mapAlertDescription(alert, eventType),
      read: false,
      createdAt: new Date().toISOString(),
    };

    setAlerts((previous) => [entry, ...previous].slice(0, 25));
  });

  useEffect(() => {
    localStorage.setItem(ALERT_STORAGE_KEY, JSON.stringify(alerts));
  }, [alerts]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user?.location?.city) {
      joinCityRoom(user.location.city);
    }
  }, [user?.location?.city]);

  const pageMeta = PAGE_META[location.pathname] || PAGE_META['/dashboard'];
  const unreadCount = alerts.filter((alert) => !alert.read).length;
  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(commandQuery.toLowerCase())
  );

  const visibleAlerts = alerts.filter((alert) => {
    if (alertFilter === 'unread') return !alert.read;
    if (alertFilter === 'critical') return alert.type === 'critical';
    if (alertFilter === 'matching') return alert.type === 'matching';
    return true;
  });

  const handleSearchSubmit = (event) => {
    if (event.key === 'Enter' && visibleNavItems[0]) {
      navigate(visibleNavItems[0].path);
      setCommandQuery('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const markAllAlertsRead = () => {
    setAlerts((previous) => previous.map((alert) => ({ ...alert, read: true })));
  };

  const clearAlerts = () => {
    setAlerts([]);
  };

  const toggleAlertRead = (id) => {
    setAlerts((previous) =>
      previous.map((alert) => (alert.id === id ? { ...alert, read: !alert.read } : alert))
    );
  };

  return (
    <div className={`layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark">SV</span>
          <div className="brand-copy">
            <div className="brand-name">SmartVCS</div>
            <div className="brand-sub">Blue response workspace</div>
          </div>
          <button className="sidebar-toggle" onClick={() => setSidebarOpen((open) => !open)} type="button">
            {sidebarOpen ? '<' : '>'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              title={!sidebarOpen ? item.label : ''}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-copy">
                <span className="nav-label">{item.label}</span>
                <span className="nav-caption">{item.caption}</span>
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-summary">
          <h3>Live Watch</h3>
          <div>
            <strong>{unreadCount}</strong>
            <span>Unread alerts</span>
          </div>
          <div>
            <strong>{alerts.length}</strong>
            <span>Stored operations events</span>
          </div>
          <div>
            <strong>{user?.location?.city || 'Global'}</strong>
            <span>Current response region</span>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">{user?.name?.slice(0, 2)?.toUpperCase() || 'SV'}</div>
          <div className="sidebar-user-copy">
            <strong>{user?.name || 'Operator'}</strong>
            <span>{user?.role || 'volunteer'}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout} type="button">
            Exit
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="shell-header">
          <div className="shell-heading">
            <div className="eyebrow">SmartVCS v2</div>
            <h1>{pageMeta.title}</h1>
            <p>{pageMeta.description}</p>
          </div>

          <div className="shell-controls">
            <label className="command-search">
              <span>/</span>
              <input
                type="text"
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                onKeyDown={handleSearchSubmit}
                placeholder="Jump to a workspace section"
              />
            </label>

            <button
              type="button"
              className="alert-toggle"
              onClick={() => setShowAlerts((open) => !open)}
            >
              <span className="status-indicator">Live</span>
              <span className="alert-count">{unreadCount}</span>
              <span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </button>
          </div>
        </header>

        {showAlerts && (
          <section className="alert-drawer">
            <div className="panel-header">
              <div>
                <div className="eyebrow">Alert Feed</div>
                <h3>Recent operational events</h3>
              </div>
              <div className="alert-toolbar">
                <button type="button" className="btn btn-outline btn-sm" onClick={markAllAlertsRead}>
                  Mark all read
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearAlerts}>
                  Clear archive
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAlerts(false)}>
                  Close
                </button>
              </div>
            </div>

            <div className="alert-filters">
              {[
                { key: 'all', label: 'All' },
                { key: 'unread', label: 'Unread' },
                { key: 'critical', label: 'Critical' },
                { key: 'matching', label: 'Matching' },
              ].map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  className={`alert-filter ${alertFilter === filter.key ? 'active' : ''}`}
                  onClick={() => setAlertFilter(filter.key)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="alert-list">
              {visibleAlerts.length > 0 ? (
                visibleAlerts.map((alert) => (
                  <div className={`alert-item ${alert.read ? 'read' : 'unread'}`} key={alert.id}>
                    <div className="alert-meta">
                      <span className={`badge badge-${alert.type === 'critical' ? 'critical' : alert.type === 'matching' ? 'open' : 'active'}`}>
                        {alert.type}
                      </span>
                      <span>{formatDateTime(alert.createdAt)}</span>
                    </div>
                    <strong>{alert.title}</strong>
                    <p>{alert.description}</p>
                    <div className="alert-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleAlertRead(alert.id)}>
                        {alert.read ? 'Mark unread' : 'Mark read'}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="alert-empty">
                  No alerts match the current filter yet.
                </div>
              )}
            </div>
          </section>
        )}

        <div className="content-wrapper">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
