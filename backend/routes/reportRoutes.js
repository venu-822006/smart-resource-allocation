const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/reportController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
router.get('/export/impact', ctrl.exportImpactReport);
router.use(protect, restrictTo('coordinator', 'admin'));
router.get('/impact', ctrl.getImpactReport);
router.get('/volunteer-performance', ctrl.getVolunteerPerformance);
router.get('/unresolved', ctrl.getUnresolvedNeeds);
router.get('/coverage', ctrl.getCoverageReport);

module.exports = router;
