const Volunteer = require('../models/Volunteer');
const { DEFAULT_PAGE_SIZE } = require('../config/constants');
const { importVolunteersFromCSV } = require('../services/volunteerImportService');
// GET /api/volunteers
exports.getVolunteers = async (req, res, next) => {
  try {
    const { city, skill, status, page = 1, limit = DEFAULT_PAGE_SIZE } = req.query;
    const filter = {};
    if (city) filter['location.city'] = city;
    if (skill) filter['skills.category'] = skill;
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [volunteers, total] = await Promise.all([
      Volunteer.find(filter).skip(skip).limit(parseInt(limit)).select('-password'),
      Volunteer.countDocuments(filter)
    ]);
    res.json({ success: true, total, data: volunteers });
  } catch (err) { next(err); }
};

// GET /api/volunteers/:id
exports.getVolunteerById = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findById(req.params.id)
      .select('-password')
      .populate('currentTask', 'title urgency location');
    
    if (!volunteer) return res.status(404).json({ success: false, message: 'Volunteer not found' });
    res.json({ success: true, data: volunteer });
  } catch (err) { next(err); }
};

// PUT /api/volunteers/:id
exports.updateVolunteer = async (req, res, next) => {
  try {
    const { password, ...updateData } = req.body; 
    const volunteer = await Volunteer.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true }).select('-password');
    
    if (!volunteer) return res.status(404).json({ success: false, message: 'Volunteer not found' });
    
    // Real-time update for dashboard
    if (req.io) req.io.emit('statsUpdated');

    res.json({ success: true, data: volunteer });
  } catch (err) { next(err); }
};

// PATCH /api/volunteers/:id/status (The one we just built!)
exports.updateVolunteerStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['active', 'inactive', 'deployed', 'on leave'];
    
    if (!allowedStatuses.includes(status.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Invalid status type' });
    }

    const volunteer = await Volunteer.findByIdAndUpdate(
      req.params.id,
      { status: status.toLowerCase() },
      { new: true }
    ).select('-password');

    if (!volunteer) return res.status(404).json({ success: false, message: 'Volunteer not found' });

    // 🚀 Trigger dashboard refresh
    if (req.io) req.io.emit('statsUpdated');

    res.json({ success: true, data: volunteer });
  } catch (err) { next(err); }
};

// PATCH /api/volunteers/:id/availability
exports.updateAvailability = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findByIdAndUpdate(
      req.params.id,
      { availability: req.body.availability },
      { new: true }
    ).select('-password');
    res.json({ success: true, data: volunteer });
  } catch (err) { next(err); }
};

// GET /api/volunteers/:id/history
exports.getVolunteerHistory = async (req, res, next) => {
  try {
    const Match = require('../models/Match');
    const history = await Match.find({ volunteer: req.params.id })
      .populate('need', 'title category urgency location status timeline')
      .sort('-createdAt')
      .limit(20);
    res.json({ success: true, data: history });
  } catch (err) { next(err); }
};

// DELETE /api/volunteers/:id
exports.deleteVolunteer = async (req, res, next) => {
  try {
    const volunteer = await Volunteer.findByIdAndDelete(req.params.id);
    
    // 🚀 Trigger dashboard refresh
    if (req.io) req.io.emit('statsUpdated');

    res.json({ success: true, message: 'Volunteer removed' });
  } catch (err) { next(err); }
};
exports.bulkImportVolunteers = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'CSV file is required' });
    }
    const result = await importVolunteersFromCSV(req.file.path);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};