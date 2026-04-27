const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/surveyController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/', ctrl.getSurveys);
router.post('/', ctrl.createSurvey);
router.post('/process-all', restrictTo('coordinator', 'admin'), ctrl.processAllPending);
router.get('/:id', ctrl.getSurveyById);
router.post('/:id/process', restrictTo('coordinator', 'admin'), ctrl.processSurveyById);

module.exports = router;
