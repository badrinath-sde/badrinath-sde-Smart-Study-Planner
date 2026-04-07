const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  subject: {
    name: { type: String, required: true },
    color: { type: String, default: '#3B82F6' }
  },
  topic: {
    type: String,
    required: [true, 'Please add a topic'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'Please add a date']
  },
  hours: {
    type: Number,
    required: [true, 'Please add hours'],
    default: 1
  },
  status: {
    type: String,
    enum: ['pending', 'completed'],
    default: 'pending'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Schedule', scheduleSchema);
