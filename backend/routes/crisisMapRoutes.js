const express = require('express');
const router = express.Router();
const {
  getAllZones,
  getZone,
  createZone,
  updateZone,
  deleteZone,
  getIncidents,
  createIncident,
  updateIncidentStatus,
  deleteIncident,
  getMessages,
  getMapOverview,
  triggerImport,
  getImportStats
} = require('../controllers/crisisMapController');

// ─── MAP OVERVIEW ─────────────────────────────────────────────────────────────
router.get('/overview', getMapOverview);

// ─── CRISIS ZONES ─────────────────────────────────────────────────────────────
router.route('/zones')
  .get(getAllZones)
  .post(createZone);

router.route('/zones/:id')
  .get(getZone)
  .put(updateZone)
  .delete(deleteZone);

// ─── INCIDENTS ────────────────────────────────────────────────────────────────
router.route('/incidents')
  .get(getIncidents)
  .post(createIncident);

router.patch('/incidents/:id/status', updateIncidentStatus);
router.delete('/incidents/:id', deleteIncident);

// ─── DISASTER MESSAGES ────────────────────────────────────────────────────────
router.get('/messages', getMessages);

// ─── CSV IMPORT ───────────────────────────────────────────────────────────────
router.post('/import', triggerImport);
router.get('/import/stats', getImportStats);

module.exports = router;