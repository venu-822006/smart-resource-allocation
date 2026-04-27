const Need = require('../models/Need');
const Volunteer = require('../models/Volunteer');
const Match = require('../models/Match');
const { NEED_STATUS, VOLUNTEER_STATUS } = require('../config/constants');

const getDashboardStats = async (city = null) => {
  const locationFilter = city ? { 'location.city': city } : {};

  const [totalNeeds, openNeeds, criticalNeeds, activeVolunteers, totalMatches, completedMatches] = await Promise.all([
    Need.countDocuments(locationFilter),
    Need.countDocuments({ ...locationFilter, status: NEED_STATUS.OPEN }),
    Need.countDocuments({ ...locationFilter, urgency: 'critical', status: NEED_STATUS.OPEN }),
    Volunteer.countDocuments({ ...locationFilter, status: VOLUNTEER_STATUS.ACTIVE }),
    Match.countDocuments(),
    Match.countDocuments({ status: 'completed' }),
  ]);

  const impactScore = completedMatches > 0
    ? Math.min(100, Math.round((completedMatches / Math.max(totalMatches, 1)) * 100))
    : 0;

  const coverageRate = openNeeds > 0
    ? Math.min(100, Math.round((activeVolunteers / openNeeds) * 100))
    : 100;

  return {
    totalNeeds,
    openNeeds,
    criticalNeeds,
    activeVolunteers,
    totalMatches,
    completedMatches,
    impactScore,
    volunteerShortage: openNeeds > activeVolunteers,
    coverageRate,
  };
};

const getNeedsByCategory = async (city = null) => {
  const matchStage = city
    ? { 'location.city': city, status: NEED_STATUS.OPEN }
    : { status: NEED_STATUS.OPEN };

  return Need.aggregate([
    { $match: matchStage },
    { $group: { _id: '$category', count: { $sum: 1 }, totalAffected: { $sum: '$affectedCount' } } },
    { $sort: { count: -1 } },
  ]);
};

const getUrgencyDistribution = async (city = null) => {
  const matchStage = city ? { 'location.city': city } : {};

  return Need.aggregate([
    { $match: matchStage },
    { $group: { _id: '$urgency', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
};

const getHotspotAreas = async (city = null) => {
  const matchStage = city
    ? { 'location.city': city, status: NEED_STATUS.OPEN }
    : { status: NEED_STATUS.OPEN };

  return Need.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$location.area',
        city: { $first: '$location.city' },
        needCount: { $sum: 1 },
        criticalCount: { $sum: { $cond: [{ $eq: ['$urgency', 'critical'] }, 1, 0] } },
        totalAffected: { $sum: '$affectedCount' },
        avgUrgencyScore: { $avg: '$urgencyScore' },
      },
    },
    { $sort: { criticalCount: -1, needCount: -1 } },
    { $limit: 10 },
  ]);
};

const getSkillGap = async (city = null) => {
  const locationFilter = city ? { 'location.city': city } : {};

  const neededSkills = await Need.aggregate([
    { $match: { ...locationFilter, status: NEED_STATUS.OPEN } },
    { $unwind: '$requiredSkills' },
    { $group: { _id: '$requiredSkills', needed: { $sum: 1 } } },
  ]);

  const availableSkills = await Volunteer.aggregate([
    { $match: { ...locationFilter, status: VOLUNTEER_STATUS.ACTIVE } },
    { $unwind: '$skills' },
    { $group: { _id: '$skills.category', available: { $sum: 1 } } },
  ]);

  const availableMap = Object.fromEntries(availableSkills.map((item) => [item._id, item.available]));

  return neededSkills
    .map((item) => ({
      skill: item._id,
      needed: item.needed,
      available: availableMap[item._id] || 0,
      gap: Math.max(0, item.needed - (availableMap[item._id] || 0)),
      coveragePercent: availableMap[item._id]
        ? Math.round((availableMap[item._id] / item.needed) * 100)
        : 0,
    }))
    .sort((a, b) => b.gap - a.gap);
};

const getMonthlyTrends = async (months = 6) => {
  const since = new Date();
  since.setMonth(since.getMonth() - months);

  return Need.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        totalNeeds: { $sum: 1 },
        resolvedNeeds: { $sum: { $cond: [{ $eq: ['$status', NEED_STATUS.RESOLVED] }, 1, 0] } },
        criticalNeeds: { $sum: { $cond: [{ $eq: ['$urgency', 'critical'] }, 1, 0] } },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);
};

module.exports = {
  getDashboardStats,
  getNeedsByCategory,
  getUrgencyDistribution,
  getHotspotAreas,
  getSkillGap,
  getMonthlyTrends,
};