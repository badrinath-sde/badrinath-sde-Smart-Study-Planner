const Schedule = require('../models/Schedule');

// @desc    Get all schedules
// @route   GET /api/schedule
const getSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.find({ userId: req.user._id }).sort({ date: 1 });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create schedule
// @route   POST /api/schedule
const createSchedule = async (req, res) => {
  try {
    const { subject, topic, date, hours } = req.body;
    if (!subject || !topic || !date) {
      return res.status(400).json({ message: 'Please fill required fields' });
    }

    const schedule = await Schedule.create({
      subject,
      topic,
      date,
      hours: hours || 1,
      userId: req.user._id
    });

    res.status(201).json(schedule);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update schedule
// @route   PUT /api/schedule/:id
const updateSchedule = async (req, res) => {
  try {
    const schedule = await Schedule.findOne({ _id: req.params.id, userId: req.user._id });
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const updatedSchedule = await Schedule.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedSchedule);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete schedule
// @route   DELETE /api/schedule/:id
const deleteSchedule = async (req, res) => {
  try {
    const schedule = await Schedule.findOne({ _id: req.params.id, userId: req.user._id });
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    await Schedule.findByIdAndDelete(req.params.id);
    res.json({ message: 'Schedule removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getSchedules, createSchedule, updateSchedule, deleteSchedule };
