const Test = require('../models/Test');
const { generateQuestions, evaluateAnswers } = require('../services/geminiService');

// @desc    Generate test questions
// @route   POST /api/tests/generate
const generateTest = async (req, res) => {
  try {
    const { subject, topic, difficulty } = req.body;
    if (!subject || !topic) {
      return res.status(400).json({ message: 'Please provide subject and topic' });
    }

    const questions = await generateQuestions(subject.name, topic, difficulty || 'Medium');

    const test = await Test.create({
      subject,
      topic,
      difficulty: difficulty || 'Medium',
      questions,
      totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
      timeLimitSeconds: 600,
      userId: req.user._id
    });

    // Return questions without correct answers
    const safeQuestions = questions.map(q => ({
      _id: q._id,
      type: q.type,
      question: q.question,
      options: q.options,
      marks: q.marks
    }));

    res.status(201).json({
      testId: test._id,
      questions: safeQuestions,
      totalMarks: test.totalMarks,
      timeLimitSeconds: test.timeLimitSeconds,
      startedAt: test.createdAt
    });
  } catch (error) {
    console.error('Generate test error:', error);
    const response = { message: 'Please try again after 5 minutes.' };
    if (process.env.GEMINI_DEBUG === 'true') {
      response.detail = error.message;
    }
    res.status(503).json(response);
  }
};

// @desc    Evaluate test answers
// @route   POST /api/tests/evaluate
const evaluateTest = async (req, res) => {
  try {
    const { testId, answers } = req.body;
    if (!testId || !answers) {
      return res.status(400).json({ message: 'Please provide test ID and answers' });
    }

    const test = await Test.findOne({ _id: testId, userId: req.user._id });
    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }

    const feedback = await evaluateAnswers(test.questions, answers);

    const score = feedback.reduce((sum, f) => sum + (f.marksAwarded || 0), 0);
    const submittedAt = new Date();
    const elapsedSeconds = Math.max(0, Math.floor((submittedAt.getTime() - new Date(test.createdAt).getTime()) / 1000));
    const timeTakenSeconds = Math.min(elapsedSeconds, test.timeLimitSeconds || 600);

    test.userAnswers = answers;
    test.score = score;
    test.feedback = feedback;
    test.timeTakenSeconds = timeTakenSeconds;
    test.submittedAt = submittedAt;
    await test.save();

    res.json({
      score,
      totalMarks: test.totalMarks,
      percentage: Math.round((score / test.totalMarks) * 100),
      feedback,
      timeTakenSeconds,
      submittedAt
    });
  } catch (error) {
    console.error('Evaluate test error:', error);
    res.status(500).json({ message: error.message || 'Failed to evaluate test' });
  }
};

// @desc    Get test history
// @route   GET /api/tests/history
const getTestHistory = async (req, res) => {
  try {
    const tests = await Test.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(tests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { generateTest, evaluateTest, getTestHistory };
