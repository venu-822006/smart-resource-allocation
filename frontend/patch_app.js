const fs = require('fs');

try {
  let code = fs.readFileSync('src/App.js', 'utf-8');

  // 1. Add Leaflet imports and CSS dark theme
  const header_addition = `
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const iconNeed = new L.Icon({ iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png', iconSize: [25, 41], iconAnchor: [12, 41] });
const iconVol = new L.Icon({ iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png', iconSize: [25, 41], iconAnchor: [12, 41] });
`;
  code = code.replace("import { jwtDecode } from 'jwt-decode';", "import { jwtDecode } from 'jwt-decode';\n" + header_addition);

  const dark_css = `
:root.dark-theme {
  --bg:#0f172a; --bg-elevated:#1e293b; --bg-card:rgba(30,41,59,0.94);
  --text-primary:#f8fafc; --text-secondary:#94a3b8; --text-muted:#64748b;
  --border:rgba(148,163,184,0.15); --border-light:rgba(148,163,184,0.1);
  --bg-sidebar:linear-gradient(180deg,#020617 0%,#0f172a 100%);
}
body.dark-theme { background: var(--bg); color: var(--text-primary); }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 9999; }
.modal-content { background: var(--bg-card); padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 500px; box-shadow: var(--shadow-lg); border: 1px solid var(--border); }
`;
  code = code.replace("body{font-family:var(--font-main)", dark_css + "\nbody{font-family:var(--font-main)");

  // 2. Add OnboardingWizard right before DashboardPage
  const onboarding_component = `
function OnboardingWizard({ user, onComplete }) {
  const [form, setForm] = useState({ city: 'Bengaluru', area: '', skills: '' });
  const handleSave = async () => {
    try {
      const skillsArr = form.skills.split(',').map(s => s.trim()).filter(Boolean).map(s => ({ category: s, proficiency: 'intermediate' }));
      const payload = { location: { city: form.city, area: form.area }, skills: skillsArr, isVerified: true };
      const res = await api.put(\`/api/volunteers/\${user.id}\`, payload);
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
`;
  code = code.replace("/* ─── CONNECTED DASHBOARD PAGE ──────────────────────────────────────────── */", onboarding_component + "\n/* ─── CONNECTED DASHBOARD PAGE ──────────────────────────────────────────── */");

  // 3. Modify AppLayout to include OnboardingWizard
  const app_layout_mod = `
  const [showOnboarding, setShowOnboarding] = useState(!user.isVerified && user.role !== 'admin');
  const handleOnboardingComplete = (updatedUser) => {
    setShowOnboarding(false);
  };
`;
  code = code.replace("const [sidebarOpen, setSidebarOpen] = useState(true);", "const [sidebarOpen, setSidebarOpen] = useState(true);\n" + app_layout_mod);
  code = code.replace("{renderPage()}", "{renderPage()}\n          {showOnboarding && <OnboardingWizard user={user} onComplete={handleOnboardingComplete} />}");

  // 4. Update DashboardPage for Export
  const dashboard_export = `
  const handleExport = (format) => {
    window.open(\`\${API_URL}/api/reports/export/impact?format=\${format}&city=Bengaluru\`, '_blank');
  };
`;
  code = code.replace("const [loading, setLoading] = useState(true);", "const [loading, setLoading] = useState(true);\n" + dashboard_export);
  code = code.replace(`<div className="hero-header">
          <div><div className="eyebrow">Mission Pulse</div><h2>Command center is live</h2></div>
        </div>`, `<div className="hero-header">
          <div><div className="eyebrow">Mission Pulse</div><h2>Command center is live</h2></div>
          <div className="toolbar-group">
            <button className="btn btn-outline" onClick={()=>handleExport('pdf')}>📄 Export PDF</button>
            <button className="btn btn-outline" onClick={()=>handleExport('excel')}>📊 Export Excel</button>
          </div>
        </div>`);

  // 5. Update VolunteersPage for CSV Import
  const target_fetchVols = `  useEffect(() => {
    const fetchVols = async () => {
      try {
        const data = await api.get('/api/volunteers');
        if (data.success) setVolunteers(data.data);
      } catch (err) { toast.error("Failed to load volunteers"); }
    };
    fetchVols();
  }, []);`;

  const volunteers_import = `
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
      const res = await fetch(\`\${API_URL}/api/volunteers/import\`, {
        method: 'POST',
        headers: { Authorization: \`Bearer \${token}\` },
        body: formData
      });
      const data = await res.json();
      if(data.success) { toast.success(\`Imported \${data.data.imported} volunteers\`); fetchVols(); }
    } catch(err) { toast.error("Import failed"); }
    if(fileRef.current) fileRef.current.value = '';
  };
`;
  code = code.replace(target_fetchVols, volunteers_import);

  code = code.replace(`<div className="hero-header"><div><h2>Field responder network</h2></div></div>`, `<div className="hero-header">
          <div><h2>Field responder network</h2></div>
          <div>
            <input type="file" ref={fileRef} style={{display:'none'}} accept=".csv" onChange={handleImport} />
            <button className="btn btn-outline" onClick={()=>fileRef.current.click()}>+ Bulk Import CSV</button>
          </div>
        </div>`);

  // 6. Update MatchingPage for Map integration
  const target_matching_page = `function MatchingPage() {
  const [needs, setNeeds] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  
  useEffect(() => {
    // Fetch both to show the matching workspace
    api.get('/api/needs').then(d => { if(d.success) setNeeds(d.data); });
    api.get('/api/volunteers').then(d => { if(d.success) setVolunteers(d.data); });
  }, []);

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-header"><div><h2>AI-powered assignment flow</h2></div></div>
      </section>
      <div className="split-layout">`;

  const matching_map = `function MatchingPage() {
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
            <Marker key={\`n-\${n._id}\`} position={[n.location.lat, n.location.lng]} icon={iconNeed}>
              <Popup><b>Need:</b> {n.title}<br/>Urgency: {n.urgency}</Popup>
            </Marker>
          ) : null)}
          {volunteers.map(v => v.location?.coordinates?.coordinates ? (
            <Marker key={\`v-\${v._id}\`} position={[v.location.coordinates.coordinates[1], v.location.coordinates.coordinates[0]]} icon={iconVol}>
              <Popup><b>Volunteer:</b> {v.name}</Popup>
            </Marker>
          ) : null)}
        </MapContainer>
      </div>

      <div className="split-layout">`;
  code = code.replace(target_matching_page, matching_map);

  // 7. Update SettingsPage
  const target_settings = `/* ─── SETTINGS PAGE ─────────────────────────────────────────────────────── */
function SettingsPage({ user, onLogout }) {
  return (
    <div className="page-shell">
      <section className="hero-panel"><h2>Settings & Preferences</h2></section>
      <div className="settings-section">
        <h3>Account</h3>
        <p>Name: {user.name}</p>
        <p>Email: {user.email}</p>
        <p>Role: {user.role}</p>
      </div>
      <div className="settings-section">
        <button className="btn btn-danger" onClick={onLogout}>Sign out of SmartVCS</button>
      </div>
    </div>
  );
}`;

  const settings_full = `/* ─── SETTINGS PAGE ─────────────────────────────────────────────────────── */
function SettingsPage({ user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [avail, setAvail] = useState([]);
  const [prefs, setPrefs] = useState({ email: true, sms: false, push: true });
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    api.get(\`/api/volunteers/\${user.id}\`).then(d => {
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
    await api.post(\`/api/volunteers/\${user.id}\`, { notificationPrefs: newPrefs });
    toast.success("Preferences updated");
  };

  const addAvail = () => setAvail([...avail, { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true }]);
  const updateAvail = (index, field, val) => { const n = [...avail]; n[index][field] = val; setAvail(n); };
  const saveAvail = async () => {
    await api.patch(\`/api/volunteers/\${user.id}/availability\`, { availability: avail });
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
              <button className={\`toggle \${theme === 'dark' ? 'on' : 'off'}\`} onClick={toggleTheme}></button>
            </div>
            <div className="settings-row">
              <div><div style={{fontWeight: 700}}>Email Alerts</div><div className="muted">Receive critical needs via email</div></div>
              <button className={\`toggle \${prefs.email ? 'on' : 'off'}\`} onClick={() => savePrefs({...prefs, email: !prefs.email})}></button>
            </div>
            <div className="settings-row">
              <div><div style={{fontWeight: 700}}>SMS Alerts</div><div className="muted">Receive SMS notifications</div></div>
              <button className={\`toggle \${prefs.sms ? 'on' : 'off'}\`} onClick={() => savePrefs({...prefs, sms: !prefs.sms})}></button>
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
}`;
  code = code.replace(target_settings, settings_full);

  // 8. Update Root App to set initial theme
  const root_app_mod = `
  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') document.documentElement.className = 'dark-theme';
  }, []);
`;
  code = code.replace("const handleLogout = () => {", root_app_mod + "\n  const handleLogout = () => {");

  fs.writeFileSync('src/App.js', code, 'utf-8');
  console.log("Patch applied successfully.");

} catch (err) {
  console.error("Error applying patch:", err);
}
