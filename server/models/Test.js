const mongoose = require('mongoose');

const testSchema = new mongoose.Schema({
  subject: {
    name: { type: String, required: true },
    color: { type: String, default: '#3B82F6' }
  },
  topic: {
    type: String,
    required: true
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  questions: [{
    type: { type: String, enum: ['short-answer', 'mcq'] },
    question: String,
    options: [String],
    correctAnswer: String,
    explanation: String,
    marks: Number
  }],
  userAnswers: [String],
  score: {
    type: Number,
    default: 0
  },
  totalMarks: {
    type: Number,
    default: 0
  },
  timeLimitSeconds: {
    type: Number,
    default: 600
  },
  timeTakenSeconds: {
    type: Number,
    default: 0
  },
  submittedAt: Date,
  feedback: [{
    question: String,
    userAnswer: String,
    correctAnswer: String,
    isCorrect: Boolean,
    suggestion: String,
    marksAwarded: Number
  }],
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Test', testSchema);
