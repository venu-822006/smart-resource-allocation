const mongoose = require('mongoose');
const { NEED_CATEGORIES, URGENCY_LEVELS, NEED_STATUS } = require('./backend/config/constants');

const urgencyKeys = ['critical', 'high', 'medium', 'low', 'minimal'];
const needStatusValues = Object.values(NEED_STATUS);

const needSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  category: { type: String, enum: NEED_CATEGORIES, required: true },
  urgency: { type: String, enum: urgencyKeys, default: 'medium' },
  urgencyScore: { type: Number, default: URGENCY_LEVELS.medium.value },
  location: {
    area: { type: String, trim: true },
    city: { type: String, trim: true, required: true },
  },
  source: {
    type: { type: String, default: 'manual' },
    reportedBy: { type: String, trim: true },
    reportedAt: { type: Date, default: Date.now },
  },
}, { timestamps: true });

const Need = mongoose.model('Need', needSchema);

const test = new Need({
  title: 'Test',
  description: 'Test desc',
  category: 'food_water',
  urgency: 'medium',
  location: { area: 'Area', city: 'City' },
  source: {
    type: 'manual',
    reportedBy: 'System',
    reportedAt: new Date()
  }
});

const err = test.validateSync();
console.log("Validation error:", err ? err.message : "Success");