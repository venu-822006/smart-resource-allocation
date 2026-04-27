const Survey = require('../models/Survey');
const { processSurvey, processPendingSurveys } = require('../services/surveyService');

// GET /api/surveys
exports.getSurveys = async (req, res, next) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    const surveys = await Survey.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(+limit);
    const total = await Survey.countDocuments(filter);
    res.json({ success: true, total, data: surveys });
  } catch (err) { next(err); }
};

// GET /api/surveys/:id
exports.getSurveyById = async (req, res, next) => {
  try {
    const survey = await Survey.findById(req.params.id).populate('extractedNeeds');
    if (!survey) return res.status(404).json({ success: false, message: 'Survey not found' });
    res.json({ success: true, data: survey });
  } catch (err) { next(err); }
};

// POST /api/surveys — submit a new field survey
exports.createSurvey = async (req, res, next) => {
  try {
    const survey = await Survey.create({ ...req.body, conductedBy: { ...req.body.conductedBy, volunteerId: req.user._id } });
    res.status(201).json({ success: true, data: survey });
  } catch (err) { next(err); }
};

// POST /api/surveys/:id/process — manually trigger processing
exports.processSurveyById = async (req, res, next) => {
  try {
    const result = await processSurvey(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

// POST /api/surveys/process-all — batch process all pending
exports.processAllPending = async (req, res, next) => {
  try {
    const result = await processPendingSurveys();
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};
