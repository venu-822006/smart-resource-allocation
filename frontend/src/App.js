import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid
} from "recharts";

// ─── GOOGLE OAUTH IMPORTS ────────────────────────────────────────────────
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';

// ─── LEAFLET IMPORTS ─────────────────────────────────────────────────────
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Icons MUST be declared AFTER importing L
const iconNeed = new L.Icon({ iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png', iconSize: [25, 41], iconAnchor: [12, 41] });
const iconVol = new L.Icon({ iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png', iconSize: [25, 41], iconAnchor: [12, 41] });

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || "782817028569-702lagkf5fuh7u6rmi0uo1k0vkm1rvbe.apps.googleusercontent.com";
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/* ─── API HELPER (Handles Tokens Automatically) ─────────────────────────── */
const api = {
  get: async (endpoint) => {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}${endpoint}`, {
      headers: { ...(token && { Authorization: `Bearer ${token}` }) }
    });
    if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
    return res.json();
  },
  post: async (endpoint, data) => {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
    return res.json();
  },
  put: async (endpoint, data) => {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
    return res.json();
  },
  patch: async (endpoint, data) => {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
    return res.json();
  }
};

/* ─── DESIGN TOKENS ─────────────────────────────────────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

:root {
  --primary:#0f4dd8; --primary-light:#3b82f6; --primary-dark:#092a7a;
  --accent:#38bdf8; --accent-light:#e0f2fe;
  --danger:#ef4444; --warning:#f59e0b; --info:#0ea5e9; --success:#10b981;
  --critical:#ef4444; --high:#f59e0b; --medium:#2563eb; --low:#10b981;
  --bg:#edf4ff; --bg-elevated:#f8fbff;
  --bg-card:rgba(255,255,255,0.94);
  --bg-sidebar:linear-gradient(180deg,#07152f 0%,#0a2d6d 48%,#0f4dd8 100%);
  --text-primary:#102040; --text-secondary:#43516e; --text-muted:#6f7f9f;
  --border:rgba(84,124,197,0.25); --border-light:rgba(132,163,220,0.18);
  --font-main:'Sora',sans-serif; --font-mono:'JetBrains Mono',monospace;
  --radius:18px; --radius-sm:12px; --radius-lg:26px;
  --shadow:0 18px 48px rgba(15,77,216,0.08);
  --shadow-lg:0 32px 70px rgba(8,44,122,0.18);
}

*{margin:0;padding:0;box-sizing:border-box;}

:root.dark-theme {
  --bg:#0f172a; --bg-elevated:#1e293b; --bg-card:rgba(30,41,59,0.94);
  --text-primary:#f8fafc; --text-secondary:#94a3b8; --text-muted:#64748b;
  --border:rgba(148,163,184,0.15); --border-light:rgba(148,163,184,0.1);
  --bg-sidebar:linear-gradient(180deg,#020617 0%,#0f172a 100%);
}
body.dark-theme { background: var(--bg); color: var(--text-primary); }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 9999; }
.modal-content { background: var(--bg-card); padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 500px; box-shadow: var(--shadow-lg); border: 1px solid var(--border); }

body{font-family:var(--font-main);background:radial-gradient(circle at top left,rgba(56,189,248,0.18),transparent 32%),radial-gradient(circle at top right,rgba(59,130,246,0.16),transparent 28%),linear-gradient(180deg,#f7fbff 0%,#edf4ff 55%,#e5efff 100%);color:var(--text-primary);font-size:14px;line-height:1.6;-webkit-font-smoothing:antialiased;}
button,input,textarea,select{font:inherit;}
button:disabled{cursor:not-allowed;opacity:0.65;}
a{color:inherit;text-decoration:none;}

::-webkit-scrollbar{width:6px;}
::-webkit-scrollbar-track{background:rgba(132,163,220,0.1);}
::-webkit-scrollbar-thumb{background:rgba(59,130,246,0.35);border-radius:999px;}

.card,.panel-shell,.hero-panel,.section-card,.queue-panel,.detail-card,.metric-card-wrap{
  background:var(--bg-card);backdrop-filter:blur(14px);
  border:1px solid var(--border-light);border-radius:var(--radius);box-shadow:var(--shadow);
}
.card{padding:22px;}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 18px;border:none;border-radius:999px;font-size:13px;font-weight:700;cursor:pointer;transition:all .18s ease;}
.btn:hover:not(:disabled){transform:translateY(-1px);}
.btn-primary{background:linear-gradient(135deg,var(--primary),var(--primary-light));color:#fff;box-shadow:0 14px 28px rgba(15,77,216,.22);}
.btn-primary:hover:not(:disabled){box-shadow:0 18px 34px rgba(15,77,216,.3);}
.btn-outline{background:rgba(255,255,255,.72);color:var(--primary);border:1px solid rgba(59,130,246,.24);}
.btn-outline:hover:not(:disabled){background:rgba(224,242,254,.75);}
.btn-ghost{background:rgba(15,77,216,.08);color:var(--text-secondary);}
.btn-danger{background:rgba(239,68,68,.12);color:var(--danger);}
.btn-sm{padding:7px 12px;font-size:12px;}
.btn-success{background:rgba(16,185,129,.14);color:var(--success);}

.badge{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;}
.badge-critical{background:rgba(239,68,68,.14);color:var(--critical);}
.badge-high{background:rgba(245,158,11,.14);color:var(--high);}
.badge-medium{background:rgba(37,99,235,.14);color:var(--medium);}
.badge-low{background:rgba(16,185,129,.14);color:var(--low);}
.badge-open{background:rgba(37,99,235,.14);color:var(--primary);}
.badge-resolved,.badge-completed,.badge-active{background:rgba(16,185,129,.14);color:var(--success);}
.badge-assigned{background:rgba(56,189,248,.16);color:var(--info);}
.badge-inactive{background:rgba(148,163,184,.2);color:#475569;}

.app-layout{display:flex;min-height:100vh;}
.sidebar{width:280px;background:var(--bg-sidebar);color:#fff;padding:18px 14px 16px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:14px;transition:width .2s ease;box-shadow:24px 0 60px rgba(7,21,47,.18);z-index:20;overflow:hidden;}
.sidebar.closed{width:78px;}
.main-content{flex:1;min-width:0;padding:18px 20px 28px;overflow-x:hidden;}

.sidebar-brand{display:flex;align-items:center;gap:12px;padding:12px;border-radius:22px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);}
.brand-mark{width:44px;height:44px;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(56,189,248,.28),rgba(255,255,255,.14));font-size:13px;font-weight:800;flex-shrink:0;}
.brand-name{font-size:16px;font-weight:800;letter-spacing:-.04em;}
.brand-sub{font-size:11px;color:rgba(255,255,255,.55);}
.sidebar-toggle{border:none;background:rgba(255,255,255,.08);color:#fff;width:30px;height:30px;border-radius:10px;cursor:pointer;margin-left:auto;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:13px;}
.sidebar-toggle:hover{background:rgba(255,255,255,.16);}
.nav-item{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;color:rgba(255,255,255,.82);cursor:pointer;transition:all .18s ease;border:1px solid transparent;}
.nav-item:hover{background:rgba(255,255,255,.08);transform:translateX(2px);}
.nav-item.active{background:linear-gradient(135deg,rgba(56,189,248,.28),rgba(59,130,246,.44));border-color:rgba(255,255,255,.14);box-shadow:0 18px 30px rgba(7,21,47,.18);}
.nav-icon{width:34px;height:34px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.08);font-size:11px;font-weight:800;flex-shrink:0;}
.nav-label{font-size:13px;font-weight:700;white-space:nowrap;}
.nav-caption{font-size:11px;color:rgba(255,255,255,.55);white-space:nowrap;}
.sidebar-summary{border-radius:18px;padding:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);}
.sidebar-user{display:flex;align-items:center;gap:10px;padding:12px;border-radius:18px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);}
.sidebar-avatar{width:38px;height:38px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(56,189,248,.22);font-weight:800;font-size:13px;flex-shrink:0;}
.logout-btn{border:none;background:rgba(239,68,68,.15);color:#fca5a5;padding:8px 10px;border-radius:10px;cursor:pointer;font-size:11px;font-weight:700;margin-left:auto;}
.logout-btn:hover{background:rgba(239,68,68,.25);}

.shell-header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:10px 6px 18px;}
.shell-heading h1{font-size:28px;font-weight:800;letter-spacing:-.05em;}
.shell-heading p{margin-top:6px;color:var(--text-secondary);max-width:680px;font-size:13px;}
.shell-controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:flex-end;}
.command-search{display:flex;align-items:center;gap:10px;min-width:300px;padding:11px 16px;border-radius:999px;background:rgba(255,255,255,.88);border:1px solid rgba(59,130,246,.16);box-shadow:var(--shadow);}
.command-search input{border:none;background:transparent;outline:none;width:100%;padding:0;font-size:13px;}
.alert-toggle{border:none;border-radius:999px;padding:11px 16px;background:rgba(255,255,255,.88);color:var(--text-primary);box-shadow:var(--shadow);cursor:pointer;display:inline-flex;align-items:center;gap:10px;font-size:13px;font-weight:600;position:relative;}
.alert-badge{min-width:20px;height:20px;border-radius:999px;background:var(--danger);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;padding:0 4px;}

.notif-drawer{margin-bottom:16px;padding:20px;border-radius:22px;background:rgba(255,255,255,.96);border:1px solid rgba(59,130,246,.16);box-shadow:0 24px 60px rgba(15,77,216,.12);animation:slideDown .2s ease;}
@keyframes slideDown{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:translateY(0);}}
.notif-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;}
.notif-header h3{font-size:16px;font-weight:800;}
.notif-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;}
.notif-item{padding:14px;border-radius:16px;border:1px solid var(--border-light);background:rgba(15,77,216,.04);transition:all .15s ease;cursor:pointer;}
.notif-item:hover{background:rgba(15,77,216,.08);border-color:rgba(59,130,246,.2);}
.notif-item.unread{border-left:3px solid var(--primary);}
.notif-item-title{font-size:13px;font-weight:700;margin-bottom:4px;}
.notif-item-desc{font-size:12px;color:var(--text-secondary);margin-bottom:6px;}
.notif-item-time{font-size:11px;color:var(--text-muted);}
.notif-type-critical{background:rgba(239,68,68,.06);border-left:3px solid var(--danger) !important;}
.notif-type-match{background:rgba(16,185,129,.05);border-left:3px solid var(--success) !important;}
.notif-type-update{background:rgba(15,77,216,.04);border-left:3px solid var(--primary) !important;}
.notif-empty{text-align:center;padding:40px;color:var(--text-muted);}
.notif-actions{display:flex;gap:8px;}

.page-shell{display:flex;flex-direction:column;gap:20px;animation:fadeIn .28s ease forwards;}
@keyframes fadeIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}
.eyebrow{color:var(--primary);font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;margin-bottom:8px;}
.hero-panel{padding:24px;}
.hero-header,.panel-header{display:flex;align-items:center;justify-content:space-between;gap:14px;}
.hero-header h2{font-size:28px;font-weight:800;letter-spacing:-.04em;margin-bottom:8px;}
.toolbar-group{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-top:20px;}
.summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:16px;}
.metric-card{padding:20px;border-radius:22px;background:linear-gradient(160deg,rgba(255,255,255,.96),rgba(232,242,255,.72));border:1px solid rgba(59,130,246,.12);box-shadow:var(--shadow);}
.metric-label{color:var(--text-secondary);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;}
.metric-value{margin-top:10px;font-size:32px;line-height:1;font-weight:800;letter-spacing:-.05em;}
.metric-note{margin-top:8px;color:var(--text-secondary);font-size:12px;}
.split-layout{display:grid;grid-template-columns:1.3fr .9fr;gap:16px;align-items:start;}
.stack{display:flex;flex-direction:column;gap:14px;}
.section-card{padding:20px;}
.queue-panel{padding:20px;}
.panel-header{margin-bottom:16px;}
.panel-header h3{font-size:17px;font-weight:800;}
.queue-list,.activity-list{display:flex;flex-direction:column;gap:10px;}
.queue-item{padding:16px;border:1px solid transparent;border-radius:16px;background:rgba(255,255,255,.72);cursor:pointer;text-align:left;width:100%;transition:all .18s ease;}
.queue-item:hover,.queue-item.active{border-color:rgba(59,130,246,.32);background:rgba(224,242,254,.72);transform:translateY(-1px);}
.incident-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
.incident-title{font-size:14px;font-weight:700;margin-bottom:3px;}
.incident-meta{font-size:12px;color:var(--text-secondary);}
.incident-description{font-size:12px;color:var(--text-secondary);margin-top:8px;}
.detail-card{padding:18px;}
.score-bar{height:8px;background:rgba(132,163,220,.2);border-radius:999px;overflow:hidden;margin-top:6px;}
.score-bar-fill{height:100%;border-radius:999px;background:linear-gradient(135deg,var(--primary-light),var(--accent));}
.muted{color:var(--text-secondary);font-size:13px;}
.empty-state{text-align:center;padding:48px 24px;color:var(--text-muted);}
.empty-state .icon{font-size:40px;margin-bottom:12px;}
.status-indicator{display:inline-flex;align-items:center;gap:7px;color:var(--text-secondary);font-size:12px;font-weight:700;}
.status-indicator::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--success);box-shadow:0 0 0 5px rgba(16,185,129,.14);}
.list-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;}

.form-group{display:flex;flex-direction:column;gap:8px;margin-bottom:14px;}
.form-group label{font-size:11px;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.08em;}
input,select,textarea{width:100%;padding:11px 14px;border:1px solid rgba(59,130,246,.16);border-radius:14px;background:rgba(255,255,255,.82);outline:none;color:var(--text-primary);transition:border-color .18s ease,box-shadow .18s ease;font-family:var(--font-main);}
input:focus,select:focus,textarea:focus{border-color:rgba(15,77,216,.4);box-shadow:0 0 0 3px rgba(59,130,246,.12);}
.form-error{background:#fce8ea;color:var(--danger);padding:9px 12px;border-radius:10px;font-size:12px;margin-bottom:12px;}
.form-success{background:rgba(16,185,129,.1);color:var(--success);padding:9px 12px;border-radius:10px;font-size:12px;margin-bottom:12px;}
.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}

.table-wrapper{overflow-x:auto;}
table{width:100%;border-collapse:collapse;}
thead tr{background:rgba(59,130,246,.06);}
th{padding:12px 14px;text-align:left;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--text-secondary);}
td{padding:13px 14px;border-bottom:1px solid var(--border-light);font-size:13px;}
tr:hover td{background:rgba(255,255,255,.6);}

.login-page{display:flex;min-height:100vh;}
.login-left{flex:1;background:var(--bg-sidebar);padding:48px;display:flex;flex-direction:column;justify-content:space-between;overflow-y:auto;}
.login-brand{display:flex;align-items:center;gap:14px;margin-bottom:32px;}
.login-tagline h2{font-size:28px;font-weight:800;color:#fff;line-height:1.3;margin-bottom:10px;}
.login-tagline p{color:rgba(255,255,255,.5);font-size:13px;}
.login-right{width:480px;display:flex;align-items:center;justify-content:center;background:var(--bg);padding:40px 32px;overflow-y:auto;}
.login-card{width:100%;}
.login-tabs{display:flex;margin-bottom:20px;border:1.5px solid var(--border);border-radius:var(--radius-sm);overflow:hidden;}
.login-tabs button{flex:1;padding:9px;border:none;background:none;font-family:var(--font-main);font-size:13px;font-weight:700;cursor:pointer;color:var(--text-secondary);}
.login-tabs button.active{background:var(--primary);color:#fff;}
.pw-bar{display:flex;gap:3px;margin-bottom:6px;}
.pw-segment{flex:1;height:4px;border-radius:2px;transition:background .2s;}
.pw-rules{display:flex;flex-direction:column;gap:3px;margin-top:6px;}
.pw-rule{display:flex;align-items:center;gap:6px;font-size:11px;}
.divider-row{display:flex;align-items:center;gap:10px;margin:14px 0;}
.divider-line{flex:1;height:1px;background:var(--border);}

.fp-shell{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;}
.fp-card{width:100%;max-width:460px;background:var(--bg-card);backdrop-filter:blur(14px);border:1px solid var(--border-light);border-radius:var(--radius-lg);box-shadow:var(--shadow-lg);padding:40px;}
.fp-icon{width:60px;height:60px;border-radius:20px;background:linear-gradient(135deg,rgba(15,77,216,.12),rgba(59,130,246,.08));display:flex;align-items:center;justify-content:center;font-size:24px;margin:0 auto 20px;}
.fp-steps{display:flex;gap:10px;margin-bottom:24px;}
.fp-step{flex:1;height:3px;border-radius:999px;background:rgba(59,130,246,.15);}
.fp-step.done{background:var(--primary);}
.back-link{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--primary);font-weight:600;cursor:pointer;background:none;border:none;padding:0;margin-bottom:20px;}

.vol-card{padding:16px;border-radius:16px;background:rgba(255,255,255,.72);border:1px solid var(--border-light);transition:all .18s ease;}
.vol-card:hover{border-color:rgba(59,130,246,.3);box-shadow:var(--shadow);}
.vol-avatar{width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,var(--primary),var(--accent));display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:15px;flex-shrink:0;}
.skill-tag{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:rgba(59,130,246,.1);color:var(--primary);font-size:11px;font-weight:700;}

.toast-container{position:fixed;top:20px;right:20px;z-index:1000;display:flex;flex-direction:column;gap:10px;pointer-events:none;}
.toast{padding:12px 16px;border-radius:14px;background:#0f172a;color:#fff;font-size:13px;font-weight:600;box-shadow:0 20px 40px rgba(15,23,42,.28);animation:toastIn .25s ease;pointer-events:all;min-width:280px;display:flex;align-items:center;gap:10px;}
.toast.success{border-left:3px solid var(--success);}
.toast.error{border-left:3px solid var(--danger);}
.toast.info{border-left:3px solid var(--info);}
@keyframes toastIn{from{opacity:0;transform:translateX(20px);}to{opacity:1;transform:translateX(0);}}

.offline-banner{position:sticky;top:0;z-index:50;background:linear-gradient(135deg,#dbeafe,#eff6ff);color:var(--primary-dark);padding:10px 16px;border-bottom:1px solid rgba(59,130,246,.18);text-align:center;font-weight:700;font-size:13px;}

.settings-section{background:var(--bg-card);border:1px solid var(--border-light);border-radius:var(--radius);padding:24px;margin-bottom:16px;box-shadow:var(--shadow);}
.settings-section h3{font-size:16px;font-weight:800;margin-bottom:4px;}
.settings-section p{font-size:12px;color:var(--text-muted);margin-bottom:20px;}
.settings-row{display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--border-light);}
.settings-row:last-child{border-bottom:none;}
.toggle{width:40px;height:22px;border-radius:999px;border:none;cursor:pointer;position:relative;transition:background .2s;}
.toggle.on{background:var(--primary);}
.toggle.off{background:rgba(148,163,184,.4);}
.toggle::after{content:'';position:absolute;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .2s;}
.toggle.on::after{left:21px;}
.toggle.off::after{left:3px;}

@media(max-width:1100px){.metric-grid{grid-template-columns:repeat(2,1fr);}.split-layout{grid-template-columns:1fr;}}
@media(max-width:768px){.login-left{display:none;}.login-right{width:100%;}.shell-header{flex-direction:column;align-items:stretch;}.command-search{min-width:auto;}.metric-grid,.summary-grid{grid-template-columns:1fr 1fr;}}
@media(max-width:480px){.metric-grid,.summary-grid{grid-template-columns:1fr;}}
`;

const PIE_COLORS = ['#ef4444', '#f59e0b', '#2563eb', '#10b981', '#38bdf8'];

/* ─── HELPERS ───────────────────────────────────────────────────────────── */
const humanize = (s = '') => s ? s.toString().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '';
const fmt = (n) => n >= 1000 ? (n/1000).toFixed(1)+'k' : String(n);
const timeAgo = (iso) => {
  if(!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return Math.floor(diff/60000)+'m ago';
  if (diff < 86400000) return Math.floor(diff/3600000)+'h ago';
  return Math.floor(diff/86400000)+'d ago';
};

/* ─── TOAST SYSTEM ──────────────────────────────────────────────────────── */
let _setToasts = null;
const toast = {
  success: (msg) => _setToasts?.(prev => [...prev, { id: Date.now(), msg, type: 'success' }]),
  error: (msg) => _setToasts?.(prev => [...prev, { id: Date.now(), msg, type: 'error' }]),
  info: (msg) => _setToasts?.(prev => [...prev, { id: Date.now(), msg, type: 'info' }]),
};

function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  _setToasts = setToasts;
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => setToasts(prev => prev.slice(1)), 3000);
    return () => clearTimeout(timer);
  }, [toasts]);
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ'}</span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ─── PASSWORD STRENGTH ─────────────────────────────────────────────────── */
function PasswordStrength({ password }) {
  if (!password) return null;
  const rules = [
    { label: 'At least 8 characters', pass: password.length >= 8 },
    { label: 'Uppercase letter (A-Z)', pass: /[A-Z]/.test(password) },
    { label: 'Lowercase letter (a-z)', pass: /[a-z]/.test(password) },
    { label: 'Number (0-9)', pass: /[0-9]/.test(password) },
    { label: 'No special characters', pass: !/[^A-Za-z0-9]/.test(password) },
  ];
  const strength = rules.filter(r => r.pass).length;
  const colors = ['','#ef4444','#f59e0b','#f59e0b','#10b981','#10b981'];
  const labels = ['','Weak','Fair','Fair','Good','Strong'];
  return (
    <div style={{ marginTop: 8 }}>
      <div className="pw-bar">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="pw-segment" style={{ background: i <= strength ? colors[strength] : 'var(--border)' }} />
        ))}
        <span style={{ fontSize: 11, fontWeight: 700, color: colors[strength], marginLeft: 8 }}>{labels[strength]}</span>
      </div>
      <div className="pw-rules">
        {rules.map(r => (
          <div key={r.label} className="pw-rule">
            <span style={{ color: r.pass ? 'var(--success)' : 'var(--text-muted)', fontSize: 13 }}>{r.pass ? '✓' : '○'}</span>
            <span style={{ fontSize: 11, color: r.pass ? 'var(--text-secondary)' : 'var(--text-muted)' }}>{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── FORGOT PASSWORD PAGE ──────────────────────────────────────────────── */
function ForgotPasswordPage({ onBack }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1500));
    setLoading(false);
    setStep(2);
    toast.success('Password reset link sent!');
  };

  return (
    <div className="fp-shell">
      <div className="fp-card">
        <button className="back-link" onClick={onBack}>← Back to login</button>
        <div className="fp-steps">
          <div className={`fp-step ${step >= 1 ? 'done' : ''}`} />
          <div className={`fp-step ${step >= 2 ? 'done' : ''}`} />
        </div>
        {step === 1 ? (
          <form onSubmit={handleSubmit}>
            <div className="fp-icon">🔑</div>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div className="eyebrow" style={{ justifyContent: 'center', display: 'flex' }}>Account Recovery</div>
              <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Reset your password</h2>
              <p className="muted" style={{ fontSize: 13 }}>Enter the email address linked to your SmartVCS account.</p>
            </div>
            {error && <div className="form-error">{error}</div>}
            <div className="form-group">
              <label>Email address *</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoFocus />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12 }} disabled={loading}>
              {loading ? 'Sending reset link...' : 'Send reset link →'}
            </button>
          </form>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div className="fp-icon" style={{ background: 'rgba(16,185,129,0.1)', margin: '0 auto 20px' }}>✉️</div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 10 }}>Reset link sent!</h2>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={onBack}>Back to login</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── REAL BACKEND CONNECTED LOGIN PAGE ─────────────────────────────────── */
const ROLES = [
  { value: 'volunteer', label: 'Volunteer', desc: 'Field volunteer' },
  { value: 'team_leader', label: 'Team Leader', desc: 'Lead a group' },
  { value: 'coordinator', label: 'Coordinator', desc: 'Manage assignments' },
  { value: 'admin', label: 'Admin', desc: 'System access' },
];

function LoginPage({ onLogin }) {
  const [page, setPage] = useState('login'); 
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', area: '', city: 'Bengaluru', role: 'coordinator' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const f = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  const pwErrors = (() => {
    if (!form.password) return [];
    const e = [];
    if (form.password.length < 8) e.push('length');
    if (!/[A-Z]/.test(form.password)) e.push('upper');
    if (!/[a-z]/.test(form.password)) e.push('lower');
    if (!/[0-9]/.test(form.password)) e.push('number');
    if (/[^A-Za-z0-9]/.test(form.password)) e.push('special');
    return e;
  })();

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: credentialResponse.credential })
      });
      
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || data.error || 'Google authentication failed');

      localStorage.setItem('token', data.token);
      toast.success('Google sign-in successful!');
      onLogin(data.user || data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGoogleError = () => setError('Google Sign-In failed or was cancelled.');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (pwErrors.length > 0) return setError('Password does not meet requirements.');
      if (form.password !== form.confirm) return setError('Passwords do not match.');
    }

    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' 
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password, role: form.role, location: { area: form.area, city: form.city } };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || data.error || 'Authentication failed');

      localStorage.setItem('token', data.token);
      toast.success(mode === 'login' ? 'Login successful!' : 'Account created!');
      onLogin(data.user || data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (page === 'forgot') return <ForgotPasswordPage onBack={() => setPage('login')} />;

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <span style={{ fontSize: 36 }}>⬡</span>
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>SmartVCS</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>Volunteer Coordination System</div>
          </div>
        </div>
        <div>
          <h2 style={{ fontSize: 32, fontWeight: 800, color: '#fff', lineHeight: 1.3, marginBottom: 12 }}>
            Connecting Volunteers<br />With Communities<br />That Need Them
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>Data-driven matching. Real-time coordination. Measurable impact.</p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-tabs">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign In</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Register</button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <GoogleLogin onSuccess={handleGoogleSuccess} onError={handleGoogleError} theme="outline" size="large" shape="circle" text="continue_with" />
          </div>

          <div className="divider-row">
            <div className="divider-line" />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>or with email</span>
            <div className="divider-line" />
          </div>

          {error && <div className="form-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label>Full Name *</label>
                  <input value={form.name} onChange={e => f('name', e.target.value)} placeholder="Your full name" required />
                </div>
                <div className="form-group">
                  <label>Role *</label>
                  <select value={form.role} onChange={e => f('role', e.target.value)}>
                    {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
              </>
            )}

            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => f('email', e.target.value)} placeholder="you@example.com" required />
            </div>

            <div className="form-group">
              <label>Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => f('password', e.target.value)}
                  placeholder="Min 8 chars"
                  required
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPw(s => !s)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                  {showPw ? '🙈' : '👁'}
                </button>
              </div>
              {mode === 'register' && <PasswordStrength password={form.password} />}
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label>Confirm Password *</label>
                <input type={showPw ? 'text' : 'password'} value={form.confirm} onChange={e => f('confirm', e.target.value)} placeholder="Re-enter your password" required
                  style={{ borderColor: form.confirm && form.confirm !== form.password ? 'var(--danger)' : '' }} />
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 12, marginTop: 4 }} disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ─── NOTIFICATION PANEL ────────────────────────────────────────────────── */
function NotificationDrawer({ notifications, onMarkAll, onMarkOne, onClose }) {
  const unread = notifications.filter(n => !n.read);
  return (
    <div className="notif-drawer">
      <div className="notif-header">
        <div><h3>Recent Events {unread.length > 0 && <span className="badge badge-critical">{unread.length} new</span>}</h3></div>
        <div className="notif-actions"><button className="btn btn-outline btn-sm" onClick={onClose}>Close ✕</button></div>
      </div>
      {notifications.length === 0 ? <p>No alerts yet.</p> : (
        <div className="notif-grid">
          {notifications.map(n => (
            <div key={n.id} className={`notif-item ${!n.read ? 'unread' : ''}`} onClick={() => onMarkOne(n.id)}>
              <div className="notif-item-title">{n.title}</div>
              <div className="notif-item-desc">{n.desc}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'DB' },
  { id: 'needs', label: 'Needs', icon: 'ND' },
  { id: 'volunteers', label: 'Volunteers', icon: 'VL' },
  { id: 'matching', label: 'Matching', icon: 'AI' },
  { id: 'surveys', label: 'Surveys', icon: 'SV' },
  { id: 'settings', label: 'Settings', icon: 'ST' },
];

function OnboardingWizard({ user, onComplete }) {
  const [form, setForm] = useState({ city: 'Bengaluru', area: '', skills: '' });
  const handleSave = async () => {
    try {
      const skillsArr = form.skills.split(',').map(s => s.trim()).filter(Boolean).map(s => ({ category: s, proficiency: 'intermediate' }));
      const payload = { location: { city: form.city, area: form.area }, skills: skillsArr, isVerified: true };
      const res = await api.put(`/api/volunteers/${user.id}`, payload);
      if (res.success) {
        toast.success("Profile completed!");
        onComplete(res.data);
      }
    } catch (err) { toast.error("Error saving profile"); }
  };
  return (
    <div className="modal-overlay">
      <div className="modal-content stack">
        <h2>Welcome to SmartVCS!</h2>
        <p className="muted">Let's complete your profile to get you matched with critical needs.</p>
        <div className="form-group"><label>City</label><input value={form.city} onChange={e=>setForm({...form, city: e.target.value})} /></div>
        <div className="form-group"><label>Area/Zone</label><input value={form.area} onChange={e=>setForm({...form, area: e.target.value})} /></div>
        <div className="form-group"><label>Skills (comma separated)</label><input placeholder="e.g. medical, food" value={form.skills} onChange={e=>setForm({...form, skills: e.target.value})} /></div>
        <button className="btn btn-primary" onClick={handleSave}>Complete Setup</button>
      </div>
    </div>
  );
}

/* ─── CONNECTED DASHBOARD PAGE ──────────────────────────────────────────── */
function DashboardPage() {
  const [stats, setStats] = useState({ openNeeds: 0, criticalNeeds: 0, coverageRate: 0, impactScore: 0 });
  const [loading, setLoading] = useState(true);

  const handleExport = (format) => {
    window.open(`${API_URL}/api/reports/export/impact?format=${format}&city=Bengaluru`, '_blank');
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const data = await api.get('/api/analytics/dashboard');
        if (data.success) {
          setStats({
            openNeeds: data.data.openNeeds || 0,
            criticalNeeds: 0, 
            coverageRate: data.data.totalVolunteers > 0 ? Math.round((data.data.deployedVolunteers / data.data.totalVolunteers) * 100) : 0,
            impactScore: 85 
          });
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-header">
          <div><div className="eyebrow">Mission Pulse</div><h2>Command center is live</h2></div>
          <div className="toolbar-group">
            <button className="btn btn-outline" onClick={()=>handleExport('pdf')}>📄 Export PDF</button>
            <button className="btn btn-outline" onClick={()=>handleExport('excel')}>📊 Export Excel</button>
          </div>
        </div>
        {loading ? <p>Loading dashboard data...</p> : (
          <div className="metric-grid">
            <div className="metric-card"><div className="metric-label">Open incidents</div><div className="metric-value">{stats.openNeeds}</div></div>
            <div className="metric-card"><div className="metric-label">Critical needs</div><div className="metric-value">{stats.criticalNeeds}</div></div>
            <div className="metric-card"><div className="metric-label">Coverage rate</div><div className="metric-value">{stats.coverageRate}%</div></div>
            <div className="metric-card"><div className="metric-label">Impact score</div><div className="metric-value">{stats.impactScore}</div></div>
          </div>
        )}
      </section>
    </div>
  );
}

/* ─── CONNECTED NEEDS PAGE ──────────────────────────────────────────────── */
function NeedsPage() {
  const [needs, setNeeds] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'food', urgency: 'high', area: '', city: 'Bengaluru', affectedCount: '', volunteersRequired: '', description: '' });

  // Fetch Needs from Backend
  useEffect(() => {
    const fetchNeeds = async () => {
      try {
        const data = await api.get('/api/needs');
        if (data.success) setNeeds(data.data);
      } catch (err) { toast.error("Failed to load needs"); }
    };
    fetchNeeds();
  }, []);

  // Post New Need to Backend
  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: form.title,
        category: form.category,
        urgency: form.urgency,
        description: form.description,
        affectedCount: Number(form.affectedCount),
        volunteersRequired: Number(form.volunteersRequired),
        location: { area: form.area, city: form.city }
      };
      
      const res = await api.post('/api/needs', payload);
      if (res.success) {
        setNeeds(prev => [res.data, ...prev]);
        setShowForm(false);
        setForm({ title: '', category: 'food', urgency: 'high', area: '', city: 'Bengaluru', affectedCount: '', volunteersRequired: '', description: '' });
        toast.success('Need created successfully!');
      }
    } catch (err) {
      toast.error("Failed to create need: " + err.message);
    }
  };

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-header">
          <div><h2>Active community needs</h2></div>
          <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>{showForm ? 'Cancel' : '+ Add Need'}</button>
        </div>
      </section>

      {showForm && (
        <section className="section-card">
          <form onSubmit={handleAdd}>
            <div className="form-grid">
              <div className="form-group">
                <label>Title *</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Category *</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {['food','medical','shelter','water','education','mental_health'].map(c => <option key={c} value={c}>{humanize(c)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Urgency *</label>
                <select value={form.urgency} onChange={e => setForm(f => ({ ...f, urgency: e.target.value }))}>
                  {['critical','high','medium','low'].map(u => <option key={u} value={u}>{humanize(u)}</option>)}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary">Create Need</button>
          </form>
        </section>
      )}

      <div className="table-wrapper section-card">
        <table>
          <thead><tr><th>Need</th><th>Urgency</th><th>Affected</th><th>Location</th></tr></thead>
          <tbody>
            {needs.map(n => (
              <tr key={n._id}><td>{n.title}</td><td><span className={`badge badge-${n.urgency}`}>{n.urgency}</span></td><td>{n.affectedCount}</td><td>{n.location?.city}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── CONNECTED VOLUNTEERS PAGE ─────────────────────────────────────────── */
function VolunteersPage() {
  const [volunteers, setVolunteers] = useState([]);
  const fileRef = useRef();

  const fetchVols = async () => {
    try {
      const data = await api.get('/api/volunteers');
      if (data.success) setVolunteers(data.data);
    } catch (err) { toast.error("Failed to load volunteers"); }
  };

  useEffect(() => { fetchVols(); }, []);

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/api/volunteers/import`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if(data.success) { toast.success(`Imported ${data.data.imported} volunteers`); fetchVols(); }
    } catch(err) { toast.error("Import failed"); }
    if(fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-header">
          <div><h2>Field responder network</h2></div>
          <div>
            <input type="file" ref={fileRef} style={{display:'none'}} accept=".csv" onChange={handleImport} />
            <button className="btn btn-outline" onClick={()=>fileRef.current.click()}>+ Bulk Import CSV</button>
          </div>
        </div>
      </section>
      <div className="list-grid">
        {volunteers.map(v => (
          <div key={v._id} className="vol-card section-card">
            <div style={{ fontWeight: 700, fontSize: 14 }}>{v.name}</div>
            <span className={`badge badge-${v.status || 'active'}`}>{v.status || 'Active'}</span>
            <div className="muted">{v.email}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── CONNECTED MATCHING PAGE ───────────────────────────────────────────── */
function MatchingPage() {
  const [needs, setNeeds] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  
  useEffect(() => {
    api.get('/api/needs').then(d => { if(d.success) setNeeds(d.data); });
    api.get('/api/volunteers').then(d => { if(d.success) setVolunteers(d.data); });
  }, []);

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-header"><div><h2>AI-powered assignment & Map View</h2></div></div>
      </section>
      
      <div className="section-card" style={{height: 400, padding: 0, overflow: 'hidden', zIndex: 0}}>
        <MapContainer center={[12.9716, 77.5946]} zoom={11} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {needs.map(n => n.location?.lat && n.location?.lng ? (
            <Marker key={`n-${n._id}`} position={[n.location.lat, n.location.lng]} icon={iconNeed}>
              <Popup><b>Need:</b> {n.title}<br/>Urgency: {n.urgency}</Popup>
            </Marker>
          ) : null)}
          {volunteers.map(v => v.location?.coordinates?.coordinates ? (
            <Marker key={`v-${v._id}`} position={[v.location.coordinates.coordinates[1], v.location.coordinates.coordinates[0]]} icon={iconVol}>
              <Popup><b>Volunteer:</b> {v.name}</Popup>
            </Marker>
          ) : null)}
        </MapContainer>
      </div>

      <div className="split-layout">
        <div className="queue-panel">
          <h3>Needs Queue ({needs.length})</h3>
          {needs.map(n => <div key={n._id} className="queue-item">{n.title}</div>)}
        </div>
        <div className="section-card">
          <h3>Available Responders ({volunteers.length})</h3>
          {volunteers.map(v => <div key={v._id} className="vol-card">{v.name}</div>)}
        </div>
      </div>
    </div>
  );
}

/* ─── CONNECTED SURVEYS PAGE ────────────────────────────────────────────── */
function SurveysPage() {
  const [surveys, setSurveys] = useState([]);

  useEffect(() => {
    api.get('/api/surveys').then(d => { if(d.success) setSurveys(d.data); }).catch(()=>console.log("No surveys loaded"));
  }, []);

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-header"><div><h2>Field survey reports</h2></div></div>
      </section>
      <div className="list-grid">
        {surveys.map(s => (
          <div key={s._id} className="section-card">
            <div style={{ fontWeight: 700 }}>{s.area || 'Unknown Area'}</div>
            <p className="muted">{s.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── SETTINGS PAGE ─────────────────────────────────────────────────────── */
function SettingsPage({ user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [avail, setAvail] = useState([]);
  const [prefs, setPrefs] = useState({ email: true, sms: false, push: true });
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    api.get(`/api/volunteers/${user.id}`).then(d => {
      if(d.success) {
        setProfile(d.data);
        setAvail(d.data.availability || []);
        if(d.data.notificationPrefs) setPrefs(d.data.notificationPrefs);
      }
    });
  }, [user.id]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('theme', next);
    document.documentElement.className = next === 'dark' ? 'dark-theme' : '';
  };

  const savePrefs = async (newPrefs) => {
    setPrefs(newPrefs);
    await api.put(`/api/volunteers/${user.id}`, { notificationPrefs: newPrefs });
    toast.success("Preferences updated");
  };

  const addAvail = () => setAvail([...avail, { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true }]);
  const updateAvail = (index, field, val) => { const n = [...avail]; n[index][field] = val; setAvail(n); };
  const saveAvail = async () => {
    await api.patch(`/api/volunteers/${user.id}/availability`, { availability: avail });
    toast.success("Availability saved");
  };

  if(!profile) return <div>Loading...</div>;

  return (
    <div className="page-shell">
      <section className="hero-panel"><h2>Settings & Profile</h2></section>
      <div className="split-layout">
        <div className="stack">
          <div className="settings-section">
            <h3>App Preferences</h3>
            <div className="settings-row">
              <div><div style={{fontWeight: 700}}>Dark Mode</div><div className="muted">Toggle dark theme appearance</div></div>
              <button className={`toggle ${theme === 'dark' ? 'on' : 'off'}`} onClick={toggleTheme}></button>
            </div>
            <div className="settings-row">
              <div><div style={{fontWeight: 700}}>Email Alerts</div><div className="muted">Receive critical needs via email</div></div>
              <button className={`toggle ${prefs.email ? 'on' : 'off'}`} onClick={() => savePrefs({...prefs, email: !prefs.email})}></button>
            </div>
            <div className="settings-row">
              <div><div style={{fontWeight: 700}}>SMS Alerts</div><div className="muted">Receive SMS notifications</div></div>
              <button className={`toggle ${prefs.sms ? 'on' : 'off'}`} onClick={() => savePrefs({...prefs, sms: !prefs.sms})}></button>
            </div>
          </div>
          <div className="settings-section">
            <h3>Availability Schedule</h3>
            {avail.map((a, i) => (
              <div key={i} className="form-grid" style={{marginBottom: 10, alignItems: 'end'}}>
                <div className="form-group"><label>Day (0=Sun, 6=Sat)</label><input type="number" min="0" max="6" value={a.dayOfWeek} onChange={e=>updateAvail(i, 'dayOfWeek', Number(e.target.value))} /></div>
                <div className="form-group"><label>Start</label><input type="time" value={a.startTime} onChange={e=>updateAvail(i, 'startTime', e.target.value)} /></div>
                <div className="form-group"><label>End</label><input type="time" value={a.endTime} onChange={e=>updateAvail(i, 'endTime', e.target.value)} /></div>
              </div>
            ))}
            <div style={{display:'flex', gap: 10, marginTop: 14}}>
              <button className="btn btn-outline" onClick={addAvail}>+ Add Time</button>
              <button className="btn btn-primary" onClick={saveAvail}>Save Schedule</button>
            </div>
          </div>
        </div>
        <div className="settings-section">
          <h3>Account Info</h3>
          <p><strong>Name:</strong> {profile.name}</p>
          <p><strong>Email:</strong> {profile.email}</p>
          <p><strong>Role:</strong> {profile.role}</p>
          <hr style={{margin: '20px 0', borderColor: 'var(--border-light)'}} />
          <button className="btn btn-danger" onClick={onLogout}>Sign out of SmartVCS</button>
        </div>
      </div>
    </div>
  );
}

/* ─── LAYOUT (MAIN APP SHELL) ───────────────────────────────────────────── */
function AppLayout({ user, onLogout }) {
  const [page, setPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [showOnboarding, setShowOnboarding] = useState(!user.isVerified && user.role !== 'admin');
  const handleOnboardingComplete = (updatedUser) => {
    setShowOnboarding(false);
  };

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage />;
      case 'needs': return <NeedsPage />;
      case 'volunteers': return <VolunteersPage />;
      case 'matching': return <MatchingPage />;
      case 'surveys': return <SurveysPage />;
      case 'settings': return <SettingsPage user={user} onLogout={onLogout} />;
      default: return <DashboardPage />;
    }
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? '' : 'closed'}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">SV</div>
          {sidebarOpen && <div className="brand-name">SmartVCS</div>}
          <button className="sidebar-toggle" onClick={() => setSidebarOpen(s => !s)}>{sidebarOpen ? '◀' : '▶'}</button>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 20 }}>
          {NAV_ITEMS.map(item => (
            <div key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}>
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </div>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header className="shell-header">
          <div className="shell-heading">
            <div className="eyebrow">SmartVCS v2</div>
            <h1>{page.toUpperCase()}</h1>
          </div>
        </header>
        <div style={{ maxWidth: 1500, margin: '0 auto' }}>
          {renderPage()}
          {showOnboarding && <OnboardingWizard user={user} onComplete={handleOnboardingComplete} />}
        </div>
      </main>
    </div>
  );
}

/* ─── ROOT APP ──────────────────────────────────────────────────────────── */
export default function App() {
  const [user, setUser] = useState(null);

  const handleLogin = (u) => setUser(u);
  
  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') document.documentElement.className = 'dark-theme';
  }, []);

  const handleLogout = () => { 
    localStorage.removeItem('token'); 
    setUser(null); 
    toast.info('Signed out successfully.'); 
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <style>{CSS}</style>
      <ToastContainer />
      {!user ? <LoginPage onLogin={handleLogin} /> : <AppLayout user={user} onLogout={handleLogout} />}
    </GoogleOAuthProvider>
  );
}