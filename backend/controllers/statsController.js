const Need = require('../models/Need');

// GET /api/stats/summary
exports.getDashboardSummary = async (req, res, next) => {
  try {
    // 1. Group by Category
    const categoryStats = await Need.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } }
    ]);

    // 2. Group by Urgency/Priority
    const urgencyStats = await Need.aggregate([
      { $group: { _id: "$urgency", count: { $sum: 1 } } }
    ]);

    res.json({ categoryStats, urgencyStats });
  } catch (err) { 
    next(err); 
  }
};