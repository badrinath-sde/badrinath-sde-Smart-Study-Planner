const Task = require('../models/Task');
const Schedule = require('../models/Schedule');
const Test = require('../models/Test');

// @desc    Get dashboard stats
// @route   GET /api/stats
const getStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const tasks = await Task.find({ userId });
    const schedules = await Schedule.find({ userId });
    const tests = await Test.find({ userId });

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const inProgressTasks = tasks.filter(t => t.status === 'in-progress').length;
    const pendingTasks = tasks.filter(t => t.status === 'pending').length;

    // Hours studied from completed schedules
    const hoursStudied = schedules
      .filter(s => s.status === 'completed')
      .reduce((sum, s) => sum + s.hours, 0);
    const totalScheduledHours = schedules.reduce((sum, s) => sum + s.hours, 0);

    // Overdue tasks
    const now = new Date();
    const overdueTasks = tasks.filter(t =>
      t.status !== 'completed' && new Date(t.dueDate) < now
    );

    // Subject-wise progress
    const subjectProgress = {};
    tasks.forEach(t => {
      const subj = t.subject.name;
      if (!subjectProgress[subj]) {
        subjectProgress[subj] = { total: 0, completed: 0, color: t.subject.color };
      }
      subjectProgress[subj].total++;
      if (t.status === 'completed') subjectProgress[subj].completed++;
    });

    // Study hours per subject
    const studyHoursPerSubject = {};
    schedules.forEach(s => {
      const subj = s.subject.name;
      if (!studyHoursPerSubject[subj]) {
        studyHoursPerSubject[subj] = { hours: 0, color: s.subject.color };
      }
      if (s.status === 'completed') {
        studyHoursPerSubject[subj].hours += s.hours;
      }
    });

    // Weekly progress (last 7 days)
    const weeklyProgress = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStr = date.toISOString().split('T')[0];

      const dayTasks = tasks.filter(t => {
        const d = new Date(t.updatedAt).toISOString().split('T')[0];
        return d === dayStr && t.status === 'completed';
      }).length;

      const dayHours = schedules.filter(s => {
        const d = new Date(s.date).toISOString().split('T')[0];
        return d === dayStr && s.status === 'completed';
      }).reduce((sum, s) => sum + s.hours, 0);

      weeklyProgress.push({
        date: dayStr,
        day: date.toLocaleDateString('en', { weekday: 'short' }),
        tasksCompleted: dayTasks,
        hoursStudied: dayHours
      });
    }

    // Recent activity
    const recentTasks = await Task.find({ userId }).sort({ updatedAt: -1 }).limit(5);
    const recentSchedules = await Schedule.find({ userId }).sort({ updatedAt: -1 }).limit(5);

    // Test stats
    const avgScore = tests.length > 0
      ? Math.round(tests.reduce((sum, t) => sum + (t.score / t.totalMarks * 100), 0) / tests.length)
      : 0;

    res.json({
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      hoursStudied,
      totalScheduledHours,
      overdueTasks,
      subjectProgress,
      studyHoursPerSubject,
      weeklyProgress,
      recentTasks,
      recentSchedules,
      totalTests: tests.length,
      avgScore
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getStats };
