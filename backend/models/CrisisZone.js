const mongoose = require('mongoose');

const CrisisZoneSchema = new mongoose.Schema({
  state: { type: String, required: true, index: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  disasterCount: { type: Number, default: 0 },
  topDisasterType: { type: String },
  severity: { type: String, enum: ['critical', 'high', 'moderate', 'low'], default: 'moderate' },
  disasterTypes: { type: Map, of: Number },
  volunteersDeployed: { type: Number, default: 0 },
  volunteersNeeded: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'contained', 'resolved'], default: 'active' },
  affectedPopulation: { type: Number, default: 0 },
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

CrisisZoneSchema.index({ lat: 1, lng: 1 });
CrisisZoneSchema.index({ severity: 1, status: 1 });

module.exports = mongoose.model('CrisisZone', CrisisZoneSchema);