const Need = require('../models/Need');
const Volunteer = require('../models/Volunteer');
const Match = require('../models/Match');
const { getSkillGap, getHotspotAreas } = require('../services/analyticsService');
const { generatePDF, generateExcel } = require('../services/exportService');
exports.getImpactReport = async (req, res, next) => {
  try {
    const { city, from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) dateFilter.$lte = new Date(to);

    const completedMatches = await Match.find({
      status: 'completed',
      ...(from || to ? { completedAt: dateFilter } : {}),
    })
      .populate('need', 'title category affectedCount location')
      .populate('volunteer', 'name location skills');

    const filteredMatches = city
      ? completedMatches.filter((match) => match.need?.location?.city === city)
      : completedMatches;

    const totalPeopleHelped = filteredMatches.reduce((total, match) => total + (match.need?.affectedCount || 1), 0);
    const totalHours = filteredMatches.reduce((total, match) => total + (match.volunteerFeedback?.hoursActual || 0), 0);

    const byCategory = {};
    filteredMatches.forEach((match) => {
      const category = match.need?.category || 'unknown';
      byCategory[category] = (byCategory[category] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        totalTasksCompleted: filteredMatches.length,
        totalPeopleHelped,
        totalVolunteerHours: totalHours,
        avgPeoplePerTask: filteredMatches.length ? Math.round(totalPeopleHelped / filteredMatches.length) : 0,
        avgHoursPerTask: filteredMatches.length ? Number((totalHours / filteredMatches.length).toFixed(1)) : 0,
        byCategory,
        period: { from, to, city: city || 'all' },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getVolunteerPerformance = async (req, res, next) => {
  try {
    const { city, limit = 20 } = req.query;
    const filter = { 'performance.tasksCompleted': { $gt: 0 } };
    if (city) filter['location.city'] = city;

    const top = await Volunteer.find(filter)
      .select('name location skills performance role status')
      .sort('-performance.tasksCompleted')
      .limit(parseInt(limit, 10));

    res.json({ success: true, data: top });
  } catch (err) {
    next(err);
  }
};

exports.getUnresolvedNeeds = async (req, res, next) => {
  try {
    const daysThreshold = parseInt(req.query.days, 10) || 7;
    const cutoff = new Date(Date.now() - daysThreshold * 24 * 60 * 60 * 1000);
    const filter = { status: 'open', createdAt: { $lte: cutoff } };
    if (req.query.city) filter['location.city'] = req.query.city;

    const unresolved = await Need.find(filter)
      .sort('-urgencyScore')
      .populate('volunteersAssigned', 'name');

    res.json({ success: true, count: unresolved.length, data: unresolved });
  } catch (err) {
    next(err);
  }
};

exports.getCoverageReport = async (req, res, next) => {
  try {
    const city = req.query.city;
    const [hotspots, skillGap] = await Promise.all([getHotspotAreas(city), getSkillGap(city)]);

    res.json({
      success: true,
      data: {
        hotspots,
        skillGap,
        summary: {
          hotspotCount: hotspots.length,
          skillsTracked: skillGap.length,
          highestGap: skillGap[0] || null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};
exports.exportImpactReport = async (req, res, next) => {
  try {
    const { format = 'pdf', city, from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) dateFilter.$lte = new Date(to);

    const completedMatches = await Match.find({
      status: 'completed',
      ...(from || to ? { completedAt: dateFilter } : {})
    })
      .populate('need', 'title category affectedCount location')
      .populate('volunteer', 'name');

    const filtered = city
      ? completedMatches.filter(m => m.need?.location?.city === city)
      : completedMatches;

    const data = filtered.map(m => ({
      title: m.need?.title || '-',
      category: m.need?.category || '-',
      city: m.need?.location?.city || '-',
      peopleHelped: m.need?.affectedCount || 0,
      hours: m.volunteerFeedback?.hoursActual || 0,
      volunteer: m.volunteer?.name || '-',
      completedAt: m.completedAt ? new Date(m.completedAt).toLocaleDateString() : '-'
    }));

    const columns = [
      { key: 'title', header: 'Need Title' },
      { key: 'category', header: 'Category' },
      { key: 'city', header: 'City' },
      { key: 'peopleHelped', header: 'People Helped' },
      { key: 'hours', header: 'Hours' },
      { key: 'volunteer', header: 'Volunteer' },
      { key: 'completedAt', header: 'Completed' }
    ];

    if (format === 'pdf') {
      const stream = generatePDF('Impact Report', data, columns);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="impact-report.pdf"');
      stream.pipe(res);
    } else {
      const buffer = generateExcel('Impact', data, columns);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="impact-report.xlsx"');
      res.send(buffer);
    }
  } catch (err) {
    next(err);
  }
};