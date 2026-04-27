const Survey = require('../models/Survey');
const Need = require('../models/Need');
const logger = require('../utils/logger');

const CATEGORY_KEYWORDS = {
  food_water: ['food', 'water', 'hunger', 'starvation', 'thirst', 'meal', 'ration', 'nutrition'],
  medical_health: ['medical', 'medicine', 'hospital', 'doctor', 'clinic', 'disease', 'illness', 'health', 'injury'],
  shelter_housing: ['shelter', 'house', 'housing', 'homeless', 'accommodation', 'roof', 'damaged home'],
  education: ['school', 'education', 'learning', 'students', 'books', 'teacher', 'tuition'],
  mental_health: ['mental', 'trauma', 'counseling', 'depression', 'anxiety', 'stress', 'grief'],
  employment: ['job', 'work', 'employment', 'income', 'livelihood', 'skill training'],
  disaster_relief: ['disaster', 'flood', 'fire', 'earthquake', 'cyclone', 'relief', 'rescue', 'emergency'],
  elderly_support: ['elderly', 'senior', 'old age', 'aged', 'grandfather', 'grandmother'],
  childcare: ['child', 'children', 'orphan', 'minor', 'kids', 'infant', 'baby'],
  women_safety: ['women', 'woman', 'girl', 'domestic', 'violence', 'sexual', 'safety'],
};

const URGENCY_KEYWORDS = {
  critical: ['dying', 'emergency', 'critical', 'life-threatening', 'immediate', 'urgent now', 'no food'],
  high: ['urgent', 'serious', 'severe', 'high risk', 'dangerous', 'soon'],
  medium: ['needed', 'important', 'required', 'struggling'],
  low: ['would help', 'could use', 'sometime', 'eventually'],
};

const classifyCategory = (text) => {
  const lower = String(text || '').toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      return category;
    }
  }

  return 'food_water';
};

const detectUrgency = (text) => {
  const lower = String(text || '').toLowerCase();

  for (const [level, keywords] of Object.entries(URGENCY_KEYWORDS)) {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      return level;
    }
  }

  return 'medium';
};

const extractNumber = (text, context) => {
  const regex = new RegExp(`(\\d+)\\s*${context}`, 'i');
  const match = String(text || '').match(regex);
  return match ? parseInt(match[1], 10) : null;
};

const extractNeedsFromSurvey = (survey) => {
  const responses = Array.isArray(survey.responses) ? survey.responses : [];

  return responses.flatMap((response) => {
    const text = String(response.answer || '').trim();
    if (text.length < 10) return [];

    const looksLikeNeed = Object.values(CATEGORY_KEYWORDS)
      .flat()
      .some((keyword) => text.toLowerCase().includes(keyword));

    if (!looksLikeNeed) return [];

    return [{
      title: `Survey Need: ${text.slice(0, 60)}${text.length > 60 ? '...' : ''}`,
      description: text,
      category: classifyCategory(text),
      urgency: detectUrgency(text),
      location: {
        area: survey.location?.area || 'Unknown Area',
        city: survey.location?.city || 'Unknown City',
        coordinates: survey.location?.coordinates
          ? [survey.location.coordinates.lng, survey.location.coordinates.lat]
          : undefined,
      },
      affectedCount: extractNumber(text, 'people') || 1,
      requiredSkills: [classifyCategory(text)],
      volunteersRequired: 1,
      fromSurvey: survey._id,
      source: {
        type: 'survey',
        reportedBy: survey.conductedBy?.name || 'Field Worker',
        reportedAt: survey.conductedAt || new Date(),
      },
    }];
  });
};

const processSurvey = async (surveyId) => {
  const survey = await Survey.findById(surveyId);
  if (!survey) throw new Error('Survey not found');
  if (survey.isProcessed) return { message: 'Already processed', needsCreated: 0 };

  const needsData = extractNeedsFromSurvey(survey);
  const createdNeeds = [];

  for (const needData of needsData) {
    const need = await Need.create(needData);
    createdNeeds.push(need._id);
  }

  survey.isProcessed = true;
  survey.extractedNeeds = createdNeeds;
  survey.status = 'processed';
  survey.processingNotes = `Auto-extracted ${createdNeeds.length} needs via keyword classification`;
  await survey.save();

  logger.info(`Survey ${surveyId} processed: ${createdNeeds.length} needs extracted`);
  return { needsCreated: createdNeeds.length, needIds: createdNeeds };
};

const processPendingSurveys = async () => {
  const pending = await Survey.find({ isProcessed: false, status: 'pending' });
  logger.info(`Processing ${pending.length} pending surveys...`);

  let totalNeeds = 0;
  for (const survey of pending) {
    try {
      const result = await processSurvey(survey._id);
      totalNeeds += result.needsCreated;
    } catch (err) {
      logger.error(`Failed to process survey ${survey._id}: ${err.message}`);
    }
  }

  return { surveysProcessed: pending.length, totalNeedsExtracted: totalNeeds };
};

module.exports = { processSurvey, processPendingSurveys, classifyCategory, detectUrgency };
