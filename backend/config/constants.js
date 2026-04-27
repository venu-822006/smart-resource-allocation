const URGENCY_LEVELS = {
  critical: { value: 4, label: 'Critical', color: '#ef4444', sla: 24 },
  high: { value: 3, label: 'High', color: '#f59e0b', sla: 72 },
  medium: { value: 2, label: 'Medium', color: '#2563eb', sla: 168 },
  low: { value: 1, label: 'Low', color: '#10b981', sla: 336 },
  minimal: { value: 0, label: 'Minimal', color: '#94a3b8', sla: 720 },
};

URGENCY_LEVELS.CRITICAL = URGENCY_LEVELS.critical;
URGENCY_LEVELS.HIGH = URGENCY_LEVELS.high;
URGENCY_LEVELS.MEDIUM = URGENCY_LEVELS.medium;
URGENCY_LEVELS.LOW = URGENCY_LEVELS.low;
URGENCY_LEVELS.MINIMAL = URGENCY_LEVELS.minimal;

const VOLUNTEER_STATUS = {
  ACTIVE: 'active',
  DEPLOYED: 'deployed',
  ON_LEAVE: 'on leave',
  INACTIVE: 'inactive',
};

const NEED_STATUS = {
  OPEN: 'open',
  ASSIGNED: 'assigned',
  RESOLVED: 'resolved',
  CANCELLED: 'cancelled',
};

const MATCHING_WEIGHTS = {
  skillMatch: 0.4,
  locationProximity: 0.25,
  availability: 0.2,
  pastExperience: 0.15,
  SKILL_MATCH: 0.4,
  LOCATION_PROXIMITY: 0.25,
  AVAILABILITY: 0.2,
  PAST_EXPERIENCE: 0.15,
};

module.exports = {
  URGENCY_LEVELS: {
    CRITICAL: { value: 5, label: 'Critical', color: '#DC2626', sla: 24 },
    HIGH:     { value: 4, label: 'High',     color: '#D97706', sla: 72 },
    MEDIUM:   { value: 3, label: 'Medium',   color: '#1E6FD9', sla: 168 },
    LOW:      { value: 2, label: 'Low',      color: '#64748B', sla: 336 },
    MINIMAL:  { value: 1, label: 'Minimal',  color: '#94A3B8', sla: 720 },
  },
  URGENCY_LEVELS,

  SKILL_CATEGORIES: [
    'Medical & Healthcare',
    'Education & Tutoring',
    'Construction & Repair',
    'Food & Nutrition',
    'Mental Health Support',
    'Legal Aid',
    'IT & Technology',
    'Transportation & Logistics',
    'Elder Care',
    'Child Care',
    'Environmental',
    'Disaster Relief',
    'Financial Counseling',
    'Language & Translation',
    'Community Outreach',
    'medical_health',
    'education',
    'construction',
    'mental_health',
    'logistics',
    'food_water',
    'childcare',
    'elderly_support',
    'women_safety',
    'employment',
    'shelter_housing',
    'disaster_relief',
    'technology',
    'legal_support',
    'community_outreach',
  ],

  NEED_CATEGORIES: [
    'Medical',
    'Education',
    'Infrastructure',
    'Food Security',
    'Mental Health',
    'Legal',
    'Technology',
    'Transport',
    'Elder Care',
    'Child Care',
    'Environment',
    'Disaster Relief',
    'Financial',
    'Language Support',
    'General Support',
    'food_water',
    'medical_health',
    'education',
    'shelter_housing',
    'mental_health',
    'employment',
    'disaster_relief',
    'elderly_support',
    'women_safety',
    'childcare',
    'construction',
    'logistics',
    'technology',
    'general_support',
  ],

  MATCHING_WEIGHTS: {
    skillMatch:       0.40,
    locationProximity: 0.25,
    availability:     0.20,
    pastExperience:   0.15,
  },

  MATCHING_WEIGHTS,
  MINIMUM_MATCH_SCORE: 30,
  MAX_MATCH_DISTANCE_KM: 50,
  DEFAULT_PAGE_SIZE: 20,

  SURVEY_KEYWORDS: {
    medical:       ['hospital', 'medicine', 'health', 'doctor', 'clinic', 'injury', 'sick', 'treatment'],
    education:     ['school', 'teacher', 'books', 'learning', 'class', 'student', 'tuition', 'study'],
    infrastructure:['road', 'bridge', 'building', 'water', 'electricity', 'repair', 'construction'],
    food:          ['food', 'hunger', 'meal', 'nutrition', 'ration', 'supply', 'shortage', 'eating'],
    medical_health: ['hospital', 'medicine', 'health', 'doctor', 'clinic', 'injury', 'sick', 'treatment'],
    education: ['school', 'teacher', 'books', 'learning', 'class', 'student', 'tuition', 'study'],
    construction: ['road', 'bridge', 'building', 'water', 'electricity', 'repair', 'construction'],
    food_water: ['food', 'hunger', 'meal', 'nutrition', 'ration', 'supply', 'shortage', 'eating'],
    mental_health: ['stress', 'anxiety', 'depression', 'counseling', 'trauma', 'mental', 'support'],
    disaster:      ['flood', 'earthquake', 'fire', 'storm', 'disaster', 'emergency', 'evacuation'],
    disaster_relief: ['flood', 'earthquake', 'fire', 'storm', 'disaster', 'emergency', 'evacuation'],
  },

  VOLUNTEER_STATUS,
  NEED_STATUS,
  TASK_STATUS: NEED_STATUS,

  ROLES: { COORDINATOR: 'coordinator', VOLUNTEER: 'volunteer', ADMIN: 'admin' },

  SOCKET_EVENTS: {
    CRITICAL_NEED:    'critical:need',
    MATCH_SUGGESTED:  'match:suggested',
    CRITICAL_NEED: 'critical:need',
    MATCH_SUGGESTED: 'match:suggested',
    DASHBOARD_UPDATE: 'dashboard:update',
    NEED_UPDATED:     'need:updated',
    NEED_UPDATED: 'need:updated',
    VOLUNTEER_JOINED: 'volunteer:joined',
    NOTIFICATION:     'notification',
    NOTIFICATION: 'notification',
  },

  PAGINATION: { DEFAULT_LIMIT: 20, MAX_LIMIT: 100 },
};
