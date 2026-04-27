// tests/unit/matchingService.test.js
const { findMatchesForNeed, findNeedsForVolunteer } = require('../../backend/services/matchingService');

// Mock mongoose models
jest.mock('../../backend/models/Volunteer');
jest.mock('../../backend/models/Need');
jest.mock('../../backend/models/Match');

const Volunteer = require('../../backend/models/Volunteer');
const Need = require('../../backend/models/Need');

describe('Matching Service', () => {
  const mockVolunteer = {
    _id: 'vol1',
    name: 'Test Volunteer',
    status: 'active',
    location: { area: 'Koramangala', city: 'Bengaluru', coordinates: { lat: 12.935, lng: 77.624 }, maxTravelKm: 10 },
    skills: [{ category: 'medical', proficiency: 'expert', yearsExp: 3 }, { category: 'education', proficiency: 'intermediate', yearsExp: 1 }],
    availability: [{ dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true }],
    performance: { tasksCompleted: 10, tasksAssigned: 12, hoursContributed: 80, reliabilityScore: 85 }
  };

  const mockNeed = {
    _id: 'need1',
    title: 'Medical camp',
    category: 'medical_health',
    urgency: 'high',
    location: { area: 'Indiranagar', city: 'Bengaluru', coordinates: { lat: 12.978, lng: 77.641 } },
    requiredSkills: ['medical'],
    volunteersRequired: 2,
    volunteersAssigned: [],
    status: 'open'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findMatchesForNeed', () => {
    it('should return ranked volunteers for a need', async () => {
      Need.findById = jest.fn().mockResolvedValue(mockNeed);
      Volunteer.find = jest.fn().mockResolvedValue([mockVolunteer]);

      const matches = await findMatchesForNeed('need1', 5);

      expect(matches).toBeInstanceOf(Array);
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0]).toHaveProperty('matchScore');
      expect(matches[0]).toHaveProperty('scoreBreakdown');
      expect(matches[0].matchScore).toBeGreaterThan(30);
    });

    it('should rank medical volunteers higher for medical needs', async () => {
      const nonMedicalVol = { ...mockVolunteer, _id: 'vol2', skills: [{ category: 'education', proficiency: 'expert' }] };
      Need.findById = jest.fn().mockResolvedValue(mockNeed);
      Volunteer.find = jest.fn().mockResolvedValue([nonMedicalVol, mockVolunteer]);

      const matches = await findMatchesForNeed('need1', 5);
      const medicalIdx = matches.findIndex(m => m.volunteer._id === 'vol1');
      const nonMedIdx = matches.findIndex(m => m.volunteer._id === 'vol2');

      if (medicalIdx !== -1 && nonMedIdx !== -1) {
        expect(matches[medicalIdx].matchScore).toBeGreaterThan(matches[nonMedIdx].matchScore);
      }
    });

    it('should throw error if need not found', async () => {
      Need.findById = jest.fn().mockResolvedValue(null);
      await expect(findMatchesForNeed('invalid_id')).rejects.toThrow('Need not found');
    });

    it('should filter out matches below score threshold', async () => {
      const poorMatchVol = {
        ...mockVolunteer,
        _id: 'vol3',
        status: 'inactive',
        skills: [],
        location: { ...mockVolunteer.location, city: 'Mumbai' }
      };
      Need.findById = jest.fn().mockResolvedValue(mockNeed);
      Volunteer.find = jest.fn().mockResolvedValue([poorMatchVol]);

      const matches = await findMatchesForNeed('need1', 5);
      matches.forEach(m => expect(m.matchScore).toBeGreaterThan(30));
    });
  });

  describe('Score components', () => {
    it('matchScore should be between 0 and 100', async () => {
      Need.findById = jest.fn().mockResolvedValue(mockNeed);
      Volunteer.find = jest.fn().mockResolvedValue([mockVolunteer]);

      const matches = await findMatchesForNeed('need1', 5);
      matches.forEach(m => {
        expect(m.matchScore).toBeGreaterThanOrEqual(0);
        expect(m.matchScore).toBeLessThanOrEqual(100);
      });
    });
  });
});
