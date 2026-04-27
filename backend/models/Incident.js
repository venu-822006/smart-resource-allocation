const mongoose = require('mongoose');

const IncidentSchema = new mongoose.Schema({
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  title: { type: String, required: true },
  category: { type: String, enum: ['EMS', 'Fire', 'Traffic', 'Other'], required: true },
  township: { type: String, index: true },
  address: { type: String },
  timestamp: { type: Date, index: true },
  priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'medium' },
  status: { type: String, enum: ['open', 'assigned', 'resolved'], default: 'open', index: true },
  assignedVolunteers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer' }],
  zipCode: { type: String },
  sourceId: { type: Number, unique: true, sparse: true } // original CSV id
}, { timestamps: true });

IncidentSchema.index({ lat: 1, lng: 1 });
IncidentSchema.index({ category: 1, status: 1 });
IncidentSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Incident', IncidentSchema);