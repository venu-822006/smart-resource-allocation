const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/volunteerController');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

// 1. Import ALL the new functions you just created in the controller
const {
  getVolunteers,
  getVolunteerById,
  updateVolunteer,
  updateVolunteerStatus,
  updateAvailability,
  getVolunteerHistory,
  deleteVolunteer,
  bulkImportVolunteers
} = require('../controllers/volunteerController');

// 2. Define the exact API endpoints for each function

// ── GET /api/volunteers
router.route('/')
  .get(getVolunteers);

// ── GET, PUT, DELETE /api/volunteers/:id
router.route('/:id')
  .get(getVolunteerById)
  .put(updateVolunteer)
  .delete(deleteVolunteer);

// ── SPECIFIC PATCH / GET ROUTES
router.patch('/:id/status', updateVolunteerStatus);
router.patch('/:id/availability', updateAvailability);
router.get('/:id/history', getVolunteerHistory);
router.post('/import', upload.single('file'), ctrl.bulkImportVolunteers);

module.exports = router;
