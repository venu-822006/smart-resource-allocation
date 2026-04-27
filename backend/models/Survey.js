const mongoose = require('mongoose');

const surveyResponseSchema = new mongoose.Schema({
  questionId: String,
  question: String,
  answer: mongoose.Schema.Types.Mixed,
  answerType: { type: String, enum: ['text', 'number', 'boolean', 'select', 'multiselect'] }
}, { _id: false });

const surveySchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['field_assessment', 'community_needs', 'volunteer_feedback', 'impact_assessment'],
    required: true
  },

  location: {
    area: String,
    city: String,
    coordinates: { lat: Number, lng: Number }
  },

  conductedBy: {
    name: String,
    organization: String,
    volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer' }
  },

  conductedAt: { type: Date, required: true },
  submittedAt: { type: Date, default: Date.now },

  responses: [surveyResponseSchema],

  // Extracted/parsed community needs from this survey
  extractedNeeds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Need'
  }],

  rawData: mongoose.Schema.Types.Mixed, // original form data
  isProcessed: { type: Boolean, default: false },
  processingNotes: String,

  attachments: [String], // scanned paper forms, photos
  status: {
    type: String,
    enum: ['pending', 'processing', 'processed', 'rejected'],
    default: 'pending'
  }
}, { timestamps: true });

module.exports = mongoose.model('Survey', surveySchema);
