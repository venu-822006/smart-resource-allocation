const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/analyticsController');

// If you have auth middleware, uncomment the line below:
// const { protect } = require('../middleware/authMiddleware');
// router.use(protect);

router.get('/dashboard', ctrl.getDashboard);
router.get('/hotspots', ctrl.getHotspots);
router.get('/skill-gap', ctrl.getSkillGapReport);
router.get('/trends', ctrl.getTrends);

module.exports = router;