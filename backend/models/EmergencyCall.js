const mongoose = require('mongoose');

const EmergencyCallSchema = new mongoose.Schema({
  lat: {
    type: Number,
    required: true
  },
  lng: {
    type: Number,
    required: true
  },
  desc: {
    type: String,
    trim: true
  },
  zip: {
    type: String,
    trim: true
  },
  title: {
    type: String,
    trim: true
  },
  timeStamp: {
    type: Date,
    required: true
  },
  twp: {
    type: String,
    trim: true
  },
  addr: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Add index for geospatial queries
EmergencyCallSchema.index({ lat: 1, lng: 1 });

module.exports = mongoose.model('EmergencyCall', EmergencyCallSchema);