const express = require('express');
const router = express.Router();

// 1. Import the ENTIRE controller object as "ctrl"
const ctrl = require('../controllers/needsController');

// 2. Import your authentication middleware
const { protect, restrictTo } = require('../middleware/authMiddleware');

// 3. Apply protection to all routes below this line
router.use(protect);

// 4. Define the routes using the "ctrl" object
router.get('/', ctrl.getNeeds);
router.post('/', ctrl.createNeed);
router.get('/:id', ctrl.getNeedById);
router.put('/:id', ctrl.updateNeed);
router.patch('/:id/status', ctrl.updateNeedStatus);
router.delete('/:id', restrictTo('admin', 'coordinator'), ctrl.deleteNeed);
router.patch('/:id/progress', ctrl.addProgressNote);

module.exports = router;