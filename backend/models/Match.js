const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer', required: true },
  need: { type: mongoose.Schema.Types.ObjectId, ref: 'Need', required: true },

  matchScore: { type: Number, min: 0, max: 100 }, // AI-computed compatibility score

  scoreBreakdown: {
    skillMatch: Number,
    locationScore: Number,
    availabilityScore: Number,
    experienceScore: Number
  },

  status: {
    type: String,
    enum: ['suggested', 'pending_volunteer', 'accepted', 'declined', 'active', 'completed', 'cancelled'],
    default: 'suggested'
  },

  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer' }, // coordinator
  assignedAt: Date,
  acceptedAt: Date,
  completedAt: Date,

  volunteerFeedback: {
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    hoursActual: Number,
    submittedAt: Date
  },

  coordinatorFeedback: {
    impactScore: { type: Number, min: 1, max: 5 },
    comment: String,
    submittedAt: Date
  },

  notifications: [{
    type: { type: String },
    sentAt: Date,
    channel: String
  }]
}, { timestamps: true });

matchSchema.index({ volunteer: 1, status: 1 });
matchSchema.index({ need: 1, status: 1 });

module.exports = mongoose.model('Match', matchSchema);
