const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { VOLUNTEER_STATUS, SKILL_CATEGORIES } = require('../config/constants');

const availabilitySchema = new mongoose.Schema({
  dayOfWeek: { type: Number, min: 0, max: 6 },
  startTime: String,
  endTime: String,
  isAvailable: { type: Boolean, default: true }
}, { _id: false });

const performanceSchema = new mongoose.Schema({
  tasksCompleted: { type: Number, default: 0 },
  tasksAssigned: { type: Number, default: 0 },
  hoursContributed: { type: Number, default: 0 },
  reliabilityScore: { type: Number, default: 100, min: 0, max: 100 },
  lastActive: Date
}, { _id: false });

const volunteerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },

  // Password: only A-Z, a-z, 0-9 allowed. No special characters.
  password: {
    type: String,
    required: function () { return !this.googleId; },
    select: false
  },

  // Google OAuth
  googleId: { type: String, sparse: true, unique: true },
  googleAccessToken: { type: String, select: false },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  profilePhoto: String,

  phone: { type: String, trim: true },

  location: {
    area: String,
    city: String,
    // 🚀 FIXED: Standard GeoJSON format required by MongoDB for 2dsphere indexing
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] } // [longitude, latitude]
    },
    maxTravelKm: { type: Number, default: 10 }
  },

  skills: [{
    category: { type: String, enum: SKILL_CATEGORIES },
    proficiency: { type: String, enum: ['beginner', 'intermediate', 'expert'], default: 'intermediate' },
    yearsExp: { type: Number, default: 0 }
  }],

  languages: [String],
  availability: [availabilitySchema],

  status: {
    type: String,
    enum: Object.values(VOLUNTEER_STATUS),
    default: VOLUNTEER_STATUS.ACTIVE
  },

  currentTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Need', default: null },
  performance: performanceSchema,
  certifications: [String],
  bio: String,
  isVerified: { type: Boolean, default: false },

  // ── EXPANDED ROLES ────────────────────────────────────────────────
  role: {
    type: String,
    enum: [
      'volunteer',        // basic field volunteer
      'team_leader',      // leads a group of volunteers on ground
      'coordinator',      // manages needs + assignments
      'field_supervisor', // supervises on-ground operations
      'data_analyst',     // read-only: reports + analytics
      'ngo_partner',      // external NGO: submit surveys + read reports
      'admin'             // full system access
    ],
    default: 'volunteer'
  },

  // auto-derived from role
  permissions: {
    canManageNeeds:      { type: Boolean, default: false },
    canAssignVolunteers: { type: Boolean, default: false },
    canViewReports:      { type: Boolean, default: false },
    canManageUsers:      { type: Boolean, default: false },
    canProcessSurveys:   { type: Boolean, default: false },
    canViewAnalytics:    { type: Boolean, default: false },
    canSubmitSurveys:    { type: Boolean, default: true  }
  },

  notificationPrefs: {
    email: { type: Boolean, default: true },
    sms:   { type: Boolean, default: false },
    push:  { type: Boolean, default: true }
  }
}, { timestamps: true, toJSON: { virtuals: true } });

// ── Role → permission map ─────────────────────────────────────────────────
const ROLE_PERMISSIONS = {
  volunteer:        { canManageNeeds: false, canAssignVolunteers: false, canViewReports: false, canManageUsers: false, canProcessSurveys: false, canViewAnalytics: false, canSubmitSurveys: true  },
  team_leader:      { canManageNeeds: false, canAssignVolunteers: true,  canViewReports: true,  canManageUsers: false, canProcessSurveys: false, canViewAnalytics: true,  canSubmitSurveys: true  },
  coordinator:      { canManageNeeds: true,  canAssignVolunteers: true,  canViewReports: true,  canManageUsers: false, canProcessSurveys: true,  canViewAnalytics: true,  canSubmitSurveys: true  },
  field_supervisor: { canManageNeeds: true,  canAssignVolunteers: true,  canViewReports: true,  canManageUsers: false, canProcessSurveys: true,  canViewAnalytics: true,  canSubmitSurveys: true  },
  data_analyst:     { canManageNeeds: false, canAssignVolunteers: false, canViewReports: true,  canManageUsers: false, canProcessSurveys: false, canViewAnalytics: true,  canSubmitSurveys: false },
  ngo_partner:      { canManageNeeds: false, canAssignVolunteers: false, canViewReports: true,  canManageUsers: false, canProcessSurveys: false, canViewAnalytics: true,  canSubmitSurveys: true  },
  admin:            { canManageNeeds: true,  canAssignVolunteers: true,  canViewReports: true,  canManageUsers: true,  canProcessSurveys: true,  canViewAnalytics: true,  canSubmitSurveys: true  }
};

volunteerSchema.pre('save', async function (next) {
  if (this.isModified('role')) {
    this.permissions = ROLE_PERMISSIONS[this.role] || ROLE_PERMISSIONS.volunteer;
  }
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});

volunteerSchema.methods.comparePassword = async function (pw) {
  return bcrypt.compare(pw, this.password);
};

volunteerSchema.virtual('completionRate').get(function () {
  if (!this.performance || this.performance.tasksAssigned === 0) return 0;
  return Math.round((this.performance.tasksCompleted / this.performance.tasksAssigned) * 100);
});

// ── INDEXES ─────────────────────────────────────────────────────────────
volunteerSchema.index({ 'location.city': 1, status: 1 });
volunteerSchema.index({ 'skills.category': 1 });

// 🚀 FIXED: The 2dsphere index pointing accurately to the GeoJSON object
volunteerSchema.index({ 'location.coordinates': '2dsphere' });

module.exports = mongoose.model('Volunteer', volunteerSchema);
module.exports.ROLE_PERMISSIONS = ROLE_PERMISSIONS;