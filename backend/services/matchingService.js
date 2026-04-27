const Volunteer = require('../models/Volunteer');
const Need = require('../models/Need');
const Match = require('../models/Match');
const {
  MATCHING_WEIGHTS,
  VOLUNTEER_STATUS,
  TASK_STATUS,
  MINIMUM_MATCH_SCORE,
} = require('../config/constants');
const logger = require('../utils/logger');

const haversineDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const extractPoint = (source) => {
  if (!source) return null;

  if (Array.isArray(source.coordinates) && source.coordinates.length === 2) {
    return { lng: source.coordinates[0], lat: source.coordinates[1] };
  }

  if (source.coordinates?.coordinates?.length === 2) {
    return {
      lng: source.coordinates.coordinates[0],
      lat: source.coordinates.coordinates[1],
    };
  }

  if (typeof source.lat === 'number' && typeof source.lng === 'number') {
    return { lat: source.lat, lng: source.lng };
  }

  return null;
};

const computeSkillScore = (volunteer, need) => {
  if (!Array.isArray(need.requiredSkills) || need.requiredSkills.length === 0) return 70;

  const volunteerSkills = Array.isArray(volunteer.skills) ? volunteer.skills : [];
  const matchedSkills = need.requiredSkills.filter((skill) =>
    volunteerSkills.some((candidate) => candidate.category === skill)
  );

  const coverage = (matchedSkills.length / need.requiredSkills.length) * 100;
  const proficiencyBonus = matchedSkills.reduce((total, skill) => {
    const profile = volunteerSkills.find((candidate) => candidate.category === skill);
    if (profile?.proficiency === 'expert') return total + 12;
    if (profile?.proficiency === 'intermediate') return total + 6;
    return total + 2;
  }, 0);

  return Math.min(100, Math.round(coverage + proficiencyBonus));
};

const computeLocationScore = (volunteer, need) => {
  const volunteerCity = volunteer.location?.city?.toLowerCase();
  const needCity = need.location?.city?.toLowerCase();
  if (!volunteerCity || !needCity) return 40;
  if (volunteerCity !== needCity) return 20;

  const volunteerPoint = extractPoint(volunteer.location);
  const needPoint = extractPoint(need.location);
  if (!volunteerPoint || !needPoint) return 85;

  const distanceKm = haversineDistance(
    volunteerPoint.lat,
    volunteerPoint.lng,
    needPoint.lat,
    needPoint.lng
  );
  const maxTravelKm = volunteer.location?.maxTravelKm || 10;

  if (distanceKm <= maxTravelKm) {
    return Math.max(65, Math.round(100 - (distanceKm / maxTravelKm) * 35));
  }

  return Math.max(10, Math.round(50 - ((distanceKm - maxTravelKm) / maxTravelKm) * 40));
};

const computeAvailabilityScore = (volunteer) => {
  if (volunteer.status !== VOLUNTEER_STATUS.ACTIVE) return 0;
  if (!Array.isArray(volunteer.availability) || volunteer.availability.length === 0) return 70;

  const availableDays = volunteer.availability.filter((slot) => slot.isAvailable).length;
  return Math.min(100, 40 + availableDays * 10);
};

const computeExperienceScore = (volunteer) => {
  const reliability = volunteer.performance?.reliabilityScore ?? 60;
  const completed = volunteer.performance?.tasksCompleted ?? 0;
  const hours = volunteer.performance?.hoursContributed ?? 0;

  return Math.min(
    100,
    Math.round(reliability * 0.7 + Math.min(completed * 2, 20) + Math.min(hours / 10, 10))
  );
};

const buildScore = (volunteer, need) => {
  const skillMatch = computeSkillScore(volunteer, need);
  const locationScore = computeLocationScore(volunteer, need);
  const availabilityScore = computeAvailabilityScore(volunteer);
  const experienceScore = computeExperienceScore(volunteer);
  const weights = MATCHING_WEIGHTS;

  const matchScore = Math.round(
    skillMatch * weights.SKILL_MATCH +
      locationScore * weights.LOCATION_PROXIMITY +
      availabilityScore * weights.AVAILABILITY +
      experienceScore * weights.PAST_EXPERIENCE
  );

  return {
    matchScore,
    scoreBreakdown: {
      skillMatch,
      locationScore,
      availabilityScore,
      experienceScore,
    },
  };
};

const findMatchesForNeed = async (needId, limit = 10) => {
  const need = await Need.findById(needId);
  if (!need) throw new Error('Need not found');

  const availableVolunteers = await Volunteer.find({ status: VOLUNTEER_STATUS.ACTIVE }).select('-password');

  return availableVolunteers
    .map((volunteer) => {
      const { matchScore, scoreBreakdown } = buildScore(volunteer, need);
      return { volunteer, matchScore, scoreBreakdown };
    })
    .filter((entry) => entry.matchScore >= MINIMUM_MATCH_SCORE)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
};

const autoMatchUrgentNeeds = async () => {
  logger.info('Running auto-match for urgent needs...');

  const urgentNeeds = await Need.find({
    urgency: { $in: ['critical', 'high'] },
    status: TASK_STATUS.OPEN,
  });

  let totalMatched = 0;

  for (const need of urgentNeeds) {
    const currentAssignments = Array.isArray(need.volunteersAssigned) ? need.volunteersAssigned.length : 0;
    const shortfall = Math.max(0, (need.volunteersRequired || 1) - currentAssignments);
    if (shortfall === 0) continue;

    const matches = await findMatchesForNeed(need._id, shortfall);

    for (const { volunteer, matchScore, scoreBreakdown } of matches) {
      const existingMatch = await Match.findOne({ volunteer: volunteer._id, need: need._id });
      if (existingMatch) continue;

      await Match.create({
        volunteer: volunteer._id,
        need: need._id,
        matchScore,
        scoreBreakdown,
        status: 'suggested',
      });

      totalMatched += 1;
    }
  }

  logger.info(`Auto-match complete: ${totalMatched} matches suggested`);
  return totalMatched;
};

const findNeedsForVolunteer = async (volunteerId, limit = 5) => {
  const volunteer = await Volunteer.findById(volunteerId).select('-password');
  if (!volunteer) throw new Error('Volunteer not found');

  const openNeeds = await Need.find({ status: TASK_STATUS.OPEN }).sort({ urgencyScore: -1, createdAt: -1 });

  return openNeeds
    .map((need) => {
      const { matchScore, scoreBreakdown } = buildScore(volunteer, need);
      return { need, matchScore, scoreBreakdown };
    })
    .filter((entry) => entry.matchScore >= MINIMUM_MATCH_SCORE)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
};

module.exports = { findMatchesForNeed, autoMatchUrgentNeeds, findNeedsForVolunteer };