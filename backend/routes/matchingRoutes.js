// matchingRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/matchingController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/need/:needId', ctrl.getMatchesForNeed);
router.get('/volunteer/:volunteerId', ctrl.getMatchesForVolunteer);
router.post('/assign', restrictTo('coordinator', 'admin'), ctrl.assignVolunteer);
router.post('/auto', restrictTo('coordinator', 'admin'), ctrl.runAutoMatch);
router.patch('/:matchId/status', ctrl.updateMatchStatus);

module.exports = router;
