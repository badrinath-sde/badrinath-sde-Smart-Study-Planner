const User = require('../models/User');

// @desc    Get user subjects
// @route   GET /api/subjects
const getSubjects = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json(user.subjects);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add subject
// @route   POST /api/subjects
const addSubject = async (req, res) => {
  try {
    const { name, color } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Please add a subject name' });
    }

    const user = await User.findById(req.user._id);
    const exists = user.subjects.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      return res.status(400).json({ message: 'Subject already exists' });
    }

    user.subjects.push({ name, color: color || '#3B82F6' });
    await user.save();
    res.status(201).json(user.subjects);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
const deleteSubject = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.subjects = user.subjects.filter(s => s._id.toString() !== req.params.id);
    await user.save();
    res.json(user.subjects);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getSubjects, addSubject, deleteSubject };
