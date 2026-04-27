const mongoose = require('mongoose');

const DisasterMessageSchema = new mongoose.Schema({
  sourceId: { type: String, unique: true },
  message: { type: String, required: true },
  original: { type: String },
  genre: { type: String, enum: ['direct', 'news', 'social'] },
  categories: [{ type: String }], // e.g. ['water', 'food', 'medical_help']
  isRelated: { type: Boolean, default: false },
  isRequest: { type: Boolean, default: false },
  urgency: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'low' },
  processed: { type: Boolean, default: false },
  linkedNeed: { type: mongoose.Schema.Types.ObjectId, ref: 'Need' },
  linkedCrisisZone: { type: mongoose.Schema.Types.ObjectId, ref: 'CrisisZone' }
}, { timestamps: true });

DisasterMessageSchema.index({ categories: 1 });
DisasterMessageSchema.index({ urgency: 1, processed: 1 });
DisasterMessageSchema.index({ '$**': 'text' }); // full text search

module.exports = mongoose.model('DisasterMessage', DisasterMessageSchema);