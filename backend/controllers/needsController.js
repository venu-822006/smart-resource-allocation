const Need = require('../models/Need');
const { emitCriticalNeedAlert } = require('../services/socketService');
const { DEFAULT_PAGE_SIZE, NEED_STATUS } = require('../config/constants');
const { sendCriticalNeedAlert } = require('../services/emailService');
const Volunteer = require('../models/Volunteer');
const broadcastDashboardUpdate = (req, need) => {
  if (!req.io) return;

  req.io.emit('dashboard:update', {
    type: 'need-updated',
    needId: need?._id,
    status: need?.status,
    urgency: need?.urgency,
    updatedAt: new Date().toISOString(),
  });
};

exports.getNeeds = async (req, res, next) => {
  try {
    const {
      city,
      category,
      urgency,
      status = NEED_STATUS.OPEN,
      page = 1,
      limit = DEFAULT_PAGE_SIZE,
      sort = '-urgencyScore',
      search,
    } = req.query;

    const filter = {};
    if (city) filter['location.city'] = city;
    if (category) filter.category = category;
    if (urgency) filter.urgency = String(urgency).toLowerCase();
    if (status && status !== 'all') filter.status = String(status).toLowerCase();
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { 'location.city': { $regex: search, $options: 'i' } },
        { 'location.area': { $regex: search, $options: 'i' } },
      ];
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.max(1, parseInt(limit, 10) || DEFAULT_PAGE_SIZE);
    const skip = (parsedPage - 1) * parsedLimit;

    const [needs, total] = await Promise.all([
      Need.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parsedLimit)
        .populate('volunteersAssigned', 'name email status performance'),
      Need.countDocuments(filter),
    ]);

    res.json({ success: true, total, page: parsedPage, data: needs });
  } catch (err) {
    next(err);
  }
};

exports.getNeedById = async (req, res, next) => {
  try {
    const need = await Need.findById(req.params.id).populate(
      'volunteersAssigned',
      'name email phone skills status performance location'
    );

    if (!need) {
      return res.status(404).json({ success: false, message: 'Need not found' });
    }

    res.json({ success: true, data: need });
  } catch (err) {
    next(err);
  }
};

exports.createNeed = async (req, res, next) => {
  try {
    const need = await Need.create({
      ...req.body,
      urgency: String(req.body.urgency || 'medium').toLowerCase(),
      source: {
        type: req.body.source?.type || 'manual',
        reportedBy: req.user?.name || req.body.source?.reportedBy || 'System',
        reportedAt: new Date(),
      },
    });

    if (need.urgency === 'critical') {
      // Real-time socket alert (existing)
      if (req.io) emitCriticalNeedAlert(req.io, need);

      // NEW: Email alert to all active coordinators/admins/field supervisors
      const coordinators = await Volunteer.find({
        role: { $in: ['coordinator', 'admin', 'field_supervisor'] },
        status: { $ne: 'inactive' }
      }).select('email name');

      await sendCriticalNeedAlert(need, coordinators);
    }

    broadcastDashboardUpdate(req, need);
    res.status(201).json({ success: true, data: need });
  } catch (err) {
    next(err);
  }
};

exports.updateNeedStatus = async (req, res, next) => {
  try {
    const status = String(req.body.status || '').toLowerCase();

    if (!Object.values(NEED_STATUS).includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid need status' });
    }

    const updates = { status };
    if (status === NEED_STATUS.RESOLVED) updates.completedAt = new Date();

    const need = await Need.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!need) {
      return res.status(404).json({ success: false, message: 'Need not found' });
    }

    broadcastDashboardUpdate(req, need);
    res.json({ success: true, data: need });
  } catch (err) {
    next(err);
  }
};

exports.deleteNeed = async (req, res, next) => {
  try {
    const need = await Need.findByIdAndDelete(req.params.id);

    if (!need) {
      return res.status(404).json({ success: false, message: 'Need not found' });
    }

    broadcastDashboardUpdate(req, need);
    res.json({ success: true, message: 'Need deleted' });
  } catch (err) {
    next(err);
  }
};

exports.addProgressNote = async (req, res, next) => {
  try {
    const { note } = req.body;
    if (!note?.trim()) {
      return res.status(400).json({ success: false, message: 'Progress note is required' });
    }

    const need = await Need.findByIdAndUpdate(
      req.params.id,
      { $push: { progressNotes: { note: note.trim(), addedBy: req.user._id, addedAt: new Date() } } },
      { new: true }
    ).populate('volunteersAssigned', 'name email');

    if (!need) {
      return res.status(404).json({ success: false, message: 'Need not found' });
    }

    broadcastDashboardUpdate(req, need);
    res.json({ success: true, data: need });
  } catch (err) {
    next(err);
  }
};
// Update a Need (e.g., marking it as resolved)
exports.updateNeed = async (req, res) => {
  try {
    const updatedNeed = await Need.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true } // Returns the updated document
    );
    
    if (!updatedNeed) {
      return res.status(404).json({ success: false, message: 'Need not found' });
    }
    
    res.status(200).json({ success: true, data: updatedNeed });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};