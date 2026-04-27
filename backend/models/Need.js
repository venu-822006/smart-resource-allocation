const mongoose = require('mongoose');
const { NEED_CATEGORIES, URGENCY_LEVELS, NEED_STATUS } = require('../config/constants');

const urgencyKeys = ['critical', 'high', 'medium', 'low', 'minimal'];
const needStatusValues = Object.values(NEED_STATUS);

const progressNoteSchema = new mongoose.Schema({
  note: { type: String, required: true, trim: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer' },
  addedAt: { type: Date, default: Date.now },
}, { _id: false });

const needSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  category: { type: String, enum: NEED_CATEGORIES, required: true },
  urgency: { type: String, enum: urgencyKeys, default: 'medium' },
  urgencyScore: { type: Number, default: URGENCY_LEVELS.medium.value },

  location: {
    area: { type: String, trim: true },
    city: { type: String, trim: true, required: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true, default: 'India' },
    lat: Number,
    lng: Number,
    coordinates: { type: [Number], default: undefined },
  },

  requiredSkills: [{ type: String }],
  estimatedHours: { type: Number, default: 4 },
  volunteersRequired: { type: Number, default: 1, min: 1 },
  volunteersAssigned: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer' }],
  affectedCount: { type: Number, default: 1, min: 0 },

  status: { type: String, enum: needStatusValues, default: NEED_STATUS.OPEN },
  source: {
    type: { type: String, default: 'manual' },
    reportedBy: { type: String, trim: true },
    reportedAt: { type: Date, default: Date.now },
  },

  fromSurvey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey' },
  progressNotes: [progressNoteSchema],
  tags: [{ type: String }],
  notes: { type: String },
  dueDate: { type: Date },
  completedAt: { type: Date },
}, { timestamps: true });

needSchema.pre('validate', function normalizeNeed(next) {
  this.urgency = String(this.urgency || 'medium').toLowerCase();
  if (!urgencyKeys.includes(this.urgency)) this.urgency = 'medium';
  this.urgencyScore = URGENCY_LEVELS[this.urgency]?.value ?? URGENCY_LEVELS.medium.value;

  this.status = String(this.status || NEED_STATUS.OPEN).toLowerCase();
  if (!needStatusValues.includes(this.status)) this.status = NEED_STATUS.OPEN;

  if (!Array.isArray(this.volunteersAssigned)) this.volunteersAssigned = [];
  if (this.volunteersAssigned.length >= this.volunteersRequired && this.status === NEED_STATUS.OPEN) {
    this.status = NEED_STATUS.ASSIGNED;
  }

  if (this.status === NEED_STATUS.RESOLVED && !this.completedAt) {
    this.completedAt = new Date();
  }

  next();
});

needSchema.index({ 'location.city': 1, urgencyScore: -1 });
needSchema.index({ status: 1, urgencyScore: -1 });
needSchema.index({ category: 1 });

module.exports = mongoose.model('Need', needSchema);