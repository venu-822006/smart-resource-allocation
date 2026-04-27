const Need = require('../models/Need');
const Volunteer = require('../models/Volunteer');

// @desc    Get top-level dashboard statistics
// @route   GET /api/analytics/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const [totalNeeds, openNeeds, totalVolunteers, deployedVolunteers] = await Promise.all([
      Need.countDocuments(),
      Need.countDocuments({ status: 'open' }),
      Volunteer.countDocuments(),
      Volunteer.countDocuments({ status: 'deployed' })
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalNeeds,
        openNeeds,
        totalVolunteers,
        deployedVolunteers,
        coverageGap: Math.max(0, openNeeds - deployedVolunteers)
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get geographic hotspots (areas with highest open needs)
// @route   GET /api/analytics/hotspots
exports.getHotspots = async (req, res, next) => {
  try {
    const hotspots = await Need.aggregate([
      { $match: { status: { $in: ['open', 'in-progress'] } } },
      { $group: { _id: '$location.city', count: { $sum: 1 }, urgentCount: { $sum: { $cond: [{ $eq: ['$urgency', 'critical'] }, 1, 0] } } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({ success: true, data: hotspots });
  } catch (err) {
    next(err);
  }
};

// @desc    Analyze required skills vs available volunteers
// @route   GET /api/analytics/skill-gap
exports.getSkillGapReport = async (req, res, next) => {
  try {
    // 1. Get Demand (Skills requested in Open Needs)
    const demand = await Need.aggregate([
      { $match: { status: 'open' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // 2. Get Supply (Available Volunteers with those skills)
    const supply = await Volunteer.aggregate([
      { $match: { status: 'available' } },
      { $unwind: '$skills' },
      { $group: { _id: '$skills', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      success: true,
      data: { demand, supply }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get disaster and resolution trends over time
// @route   GET /api/analytics/trends
exports.getTrends = async (req, res, next) => {
  try {
    const trends = await Need.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          reported: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]);

    res.status(200).json({ success: true, data: trends });
  } catch (err) {
    next(err);
  }
};