const { findMatchesForNeed, autoMatchUrgentNeeds, findNeedsForVolunteer } = require('../services/matchingService');
const Match = require('../models/Match');
const Need = require('../models/Need');
const Volunteer = require('../models/Volunteer');
const { emitMatchSuggestion } = require('../services/socketService');

exports.getMatchesForNeed = async (req, res, next) => {
  try {
    const { needId } = req.params;
    const { limit = 10 } = req.query;
    const matches = await findMatchesForNeed(needId, parseInt(limit, 10));
    res.json({ success: true, count: matches.length, data: matches });
  } catch (err) {
    next(err);
  }
};

exports.getMatchesForVolunteer = async (req, res, next) => {
  try {
    const { volunteerId } = req.params;
    const matches = await findNeedsForVolunteer(volunteerId);
    res.json({ success: true, count: matches.length, data: matches });
  } catch (err) {
    next(err);
  }
};

exports.assignVolunteer = async (req, res, next) => {
  try {
    const { volunteerId, needId } = req.body;

    const [volunteer, need] = await Promise.all([
      Volunteer.findById(volunteerId),
      Need.findById(needId),
    ]);

    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'Volunteer not found' });
    }

    if (!need) {
      return res.status(404).json({ success: false, message: 'Need not found' });
    }

    let match = await Match.findOne({ volunteer: volunteerId, need: needId });
    if (!match) {
      match = await Match.create({
        volunteer: volunteerId,
        need: needId,
        status: 'accepted',
        assignedBy: req.user._id,
        assignedAt: new Date(),
      });
    } else {
      match.status = 'accepted';
      match.assignedAt = new Date();
      await match.save();
    }

    if (!need.volunteersAssigned.some((assignedId) => assignedId.toString() === volunteerId)) {
      need.volunteersAssigned.push(volunteerId);
      if (need.volunteersAssigned.length >= need.volunteersRequired) {
        need.status = 'assigned';
      }
      await need.save();
    }

    volunteer.currentTask = needId;
    volunteer.status = 'deployed';
    volunteer.performance = volunteer.performance || {};
    volunteer.performance.tasksAssigned = (volunteer.performance.tasksAssigned || 0) + 1;
    await volunteer.save();

    if (req.io) {
      emitMatchSuggestion(req.io, volunteerId, { ...match.toObject(), need });
      req.io.emit('dashboard:update', {
        type: 'assignment-created',
        needId,
        volunteerId,
        updatedAt: new Date().toISOString(),
      });
    }

    res.json({ success: true, data: match });
  } catch (err) {
    next(err);
  }
};

exports.runAutoMatch = async (req, res, next) => {
  try {
    const totalMatched = await autoMatchUrgentNeeds();
    res.json({ success: true, message: 'Auto-match complete', totalMatchesSuggested: totalMatched });
  } catch (err) {
    next(err);
  }
};

exports.updateMatchStatus = async (req, res, next) => {
  try {
    const { matchId } = req.params;
    const { status, feedback } = req.body;

    const match = await Match.findById(matchId).populate('need volunteer');
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    match.status = status;
    if (status === 'accepted') match.acceptedAt = new Date();
    if (status === 'completed') {
      match.completedAt = new Date();
      if (feedback) {
        match.volunteerFeedback = { ...feedback, submittedAt: new Date() };
      }

      await Volunteer.findByIdAndUpdate(match.volunteer._id, {
        $inc: { 'performance.tasksCompleted': 1 },
        $set: { status: 'active', currentTask: null },
      });

      await Need.findByIdAndUpdate(match.need._id, {
        $set: { status: 'resolved', completedAt: new Date() },
      });
    }

    await match.save();
    res.json({ success: true, data: match });
  } catch (err) {
    next(err);
  }
};