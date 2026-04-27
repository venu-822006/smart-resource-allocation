const mongoose = require('mongoose');

const DisasterSchema = new mongoose.Schema({
  declarationNumber: String,
  declarationType: String,
  declarationDate: Date,
  state: String,
  county: String,
  disasterType: { type: String, index: true }, // Indexed for fast filtering
  disasterTitle: String,
  startDate: Date,
  endDate: Date,
  programs: {
    individualAssistance: Boolean,
    publicAssistance: Boolean
  }
});

// Compound index for fast geographical and type-based queries
DisasterSchema.index({ state: 1, disasterType: 1 });

module.exports = mongoose.model('Disaster', DisasterSchema);