/**
 * Crisis Map Controller
 * High-throughput CRUD for crisis zones, incidents, and volunteer deployment
 */

const CrisisZone = require('../models/CrisisZone');
const Incident = require('../models/Incident');
const DisasterMessage = require('../models/DisasterMessage');
const Volunteer = require('../models/Volunteer');
const EmergencyCall = require('../models/EmergencyCall');
const { runFullImport, getImportStats } = require('../services/csvImportService');
const path = require('path');

// ─── CRISIS ZONES ────────────────────────────────────────────────────────────

/**
 * GET /api/crisis-map/zones
 * Returns all crisis zones with deployment color coding
 */
exports.getAllZones = async (req, res, next) => {
  try {
    const { severity, status, state } = req.query;
    const filter = {};
    if (severity) filter.severity = { $in: severity.split(',') };
    if (status)   filter.status   = { $in: status.split(',') };
    if (state)    filter.state    = state.toUpperCase();

    const zones = await CrisisZone.find(filter)
      .select('-__v')
      .lean();

    // Add color coding
    const colored = zones.map(z => ({
      ...z,
      mapColor: getZoneColor(z),
      coverageRatio: z.volunteersNeeded > 0
        ? Math.min(1, z.volunteersDeployed / z.volunteersNeeded)
        : 0
    }));

    res.json({ success: true, count: colored.length, data: colored });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/crisis-map/zones/:id
 */
exports.getZone = async (req, res, next) => {
  try {
    const zone = await CrisisZone.findById(req.params.id).lean();
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found' });

    // Attach nearby incidents
    const incidents = await Incident.find({
      lat: { $gte: zone.lat - 2, $lte: zone.lat + 2 },
      lng: { $gte: zone.lng - 2, $lte: zone.lng + 2 },
      status: { $ne: 'resolved' }
    }).limit(20).lean();

    res.json({ success: true, data: { ...zone, nearbyIncidents: incidents } });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/crisis-map/zones
 */
exports.createZone = async (req, res, next) => {
  try {
    const zone = await CrisisZone.create(req.body);
    res.status(201).json({ success: true, data: zone });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/crisis-map/zones/:id
 */
exports.updateZone = async (req, res, next) => {
  try {
    const zone = await CrisisZone.findByIdAndUpdate(
      req.params.id,
      { ...req.body, lastUpdated: new Date() },
      { new: true, runValidators: true }
    );
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found' });
    res.json({ success: true, data: zone });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/crisis-map/zones/:id
 */
exports.deleteZone = async (req, res, next) => {
  try {
    const zone = await CrisisZone.findByIdAndDelete(req.params.id);
    if (!zone) return res.status(404).json({ success: false, message: 'Zone not found' });
    res.json({ success: true, message: 'Zone removed' });
  } catch (err) {
    next(err);
  }
};

// ─── INCIDENTS ────────────────────────────────────────────────────────────────

/**
 * GET /api/crisis-map/incidents
 * Paginated, filterable, spatial incidents
 */
exports.getIncidents = async (req, res, next) => {
  try {
    const {
      page = 1, limit = 50,
      category, status, priority, township,
      latMin, latMax, lngMin, lngMax,
      startDate, endDate
    } = req.query;

    const filter = {};
    if (category)  filter.category = { $in: category.split(',') };
    if (status)    filter.status   = { $in: status.split(',') };
    if (priority)  filter.priority = { $in: priority.split(',') };
    if (township)  filter.township = new RegExp(township, 'i');

    // Bounding box filter
    if (latMin || latMax) filter.lat = { $gte: parseFloat(latMin || -90), $lte: parseFloat(latMax || 90) };
    if (lngMin || lngMax) filter.lng = { $gte: parseFloat(lngMin || -180), $lte: parseFloat(lngMax || 180) };

    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate)   filter.timestamp.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [data, total] = await Promise.all([
      Incident.find(filter).sort({ timestamp: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Incident.countDocuments(filter)
    ]);

    // Add color coding
    const colored = data.map(i => ({ ...i, mapColor: getIncidentColor(i) }));

    res.json({
      success: true,
      data: colored,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/crisis-map/incidents
 */
exports.createIncident = async (req, res, next) => {
  try {
    const incident = await Incident.create(req.body);
    // Real-time notification via socket
    if (req.app.get('io')) {
      req.app.get('io').emit('incident:new', incident);
    }
    res.status(201).json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/crisis-map/incidents/:id/status
 */
exports.updateIncidentStatus = async (req, res, next) => {
  try {
    const { status, assignedVolunteers } = req.body;
    const update = { status };
    if (assignedVolunteers) update.assignedVolunteers = assignedVolunteers;

    const incident = await Incident.findByIdAndUpdate(
      req.params.id, update, { new: true }
    ).populate('assignedVolunteers', 'name skills currentLocation');

    if (!incident) return res.status(404).json({ success: false, message: 'Incident not found' });

    if (req.app.get('io')) {
      req.app.get('io').emit('incident:updated', incident);
    }
    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/crisis-map/incidents/:id
 */
exports.deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) return res.status(404).json({ success: false, message: 'Incident not found' });
    res.json({ success: true, message: 'Incident removed' });
  } catch (err) {
    next(err);
  }
};

// ─── DISASTER MESSAGES ────────────────────────────────────────────────────────

/**
 * GET /api/crisis-map/messages
 */
exports.getMessages = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, urgency, genre, category, search, processed } = req.query;
    const filter = {};
    if (urgency)    filter.urgency = { $in: urgency.split(',') };
    if (genre)      filter.genre   = genre;
    if (processed !== undefined) filter.processed = processed === 'true';
    if (category)   filter.categories = { $in: category.split(',') };
    if (search)     filter.$text = { $search: search };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [data, total] = await Promise.all([
      DisasterMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      DisasterMessage.countDocuments(filter)
    ]);

    res.json({
      success: true, data, total,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    next(err);
  }
};

// ─── MAP OVERVIEW ─────────────────────────────────────────────────────────────

/**
 * GET /api/crisis-map/overview
 * Single endpoint for full map state — crisis zones + incident clusters + volunteer positions
 */
exports.getMapOverview = async (req, res, next) => {
  try {
    const [zones, recentIncidents, emergencyCalls, stats] = await Promise.all([
      CrisisZone.find({}).lean(),
      Incident.find({ status: { $ne: 'resolved' } })
        .sort({ timestamp: -1 })
        .limit(500)
        .select('lat lng category priority status township title timestamp')
        .lean(),
      EmergencyCall.find({})
        .limit(1000)
        .select('lat lng desc title timeStamp twp addr')
        .lean(),
      getMapStats()
    ]);

    const coloredZones = zones.map(z => ({
      ...z,
      mapColor: getZoneColor(z),
      coverageRatio: z.volunteersNeeded > 0 ? Math.min(1, z.volunteersDeployed / z.volunteersNeeded) : 0
    }));

    const coloredIncidents = recentIncidents.map(i => ({
      ...i,
      mapColor: getIncidentColor(i)
    }));

    // Format emergency calls for heatmap
    const formattedCalls = emergencyCalls.map(call => ({
      _id: call._id,
      lat: call.lat,
      lng: call.lng,
      title: call.title,
      desc: call.desc,
      township: call.twp,
      addr: call.addr,
      timestamp: call.timeStamp,
      category: call.title?.split(':')[0] || 'Other',
      mapColor: getIncidentColor({ category: call.title?.split(':')[0] || 'Other' })
    }));

    res.json({
      success: true,
      data: {
        zones: coloredZones,
        incidents: [...coloredIncidents, ...formattedCalls],
        stats
      }
    });
  } catch (err) {
    next(err);
  }
};

// ─── CSV IMPORT ───────────────────────────────────────────────────────────────

/**
 * POST /api/crisis-map/import
 * Trigger CSV import from data directory
 */
exports.triggerImport = async (req, res, next) => {
  try {
    const dataDir = req.body.dataDir || path.join(__dirname, '../../data/raw');

    // Run both import processes
    runFullImport(dataDir).catch(console.error);

    // Also run the massive 911 data ingest
    const { spawn } = require('child_process');
    const ingestProcess = spawn('node', ['scripts/massiveIngest.js'], {
      cwd: path.join(__dirname, '../..'),
      stdio: 'inherit'
    });

    ingestProcess.on('close', (code) => {
      console.log(`Massive ingest process exited with code ${code}`);
    });

    res.json({ success: true, message: 'Import pipeline started', dataDir });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/crisis-map/import/stats
 */
exports.getImportStats = async (req, res, next) => {
  try {
    const stats = await getImportStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function getZoneColor(zone) {
  const { severity, volunteersDeployed, volunteersNeeded } = zone;
  const coverage = volunteersNeeded > 0 ? volunteersDeployed / volunteersNeeded : 0;

  if (severity === 'critical' && coverage < 0.3) return '#FF1744'; // bright red — critical, understaffed
  if (severity === 'critical') return '#FF6D00';                    // orange — critical but staffed
  if (severity === 'high' && coverage < 0.5) return '#FF9100';     // amber — high severity
  if (coverage >= 0.8) return '#00E676';                           // green — well covered
  if (coverage >= 0.5) return '#FFEA00';                           // yellow — partially covered
  return '#E040FB';                                                 // purple — needs volunteers
}

function getIncidentColor(incident) {
  if (incident.category === 'Fire') return '#FF3D00';   // deep orange-red
  if (incident.category === 'EMS')  return '#2979FF';   // blue
  if (incident.category === 'Traffic') return '#FFD600'; // amber
  return '#78909C';                                      // grey — other
}

async function getMapStats() {
  const [
    totalIncidents, openIncidents, criticalZones, totalZones,
    deployedVolunteers, totalMessages
  ] = await Promise.all([
    Incident.countDocuments(),
    Incident.countDocuments({ status: 'open' }),
    CrisisZone.countDocuments({ severity: 'critical' }),
    CrisisZone.countDocuments(),
    Incident.aggregate([
      { $match: { status: 'assigned' } },
      { $group: { _id: null, total: { $sum: { $size: '$assignedVolunteers' } } } }
    ]),
    DisasterMessage.countDocuments({ urgency: { $in: ['critical', 'high'] } })
  ]);

  return {
    totalIncidents,
    openIncidents,
    criticalZones,
    totalZones,
    deployedVolunteers: deployedVolunteers[0]?.total || 0,
    urgentMessages: totalMessages
  };
}