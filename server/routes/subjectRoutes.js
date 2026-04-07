const express = require('express');
const router = express.Router();
const { getSubjects, addSubject, deleteSubject } = require('../controllers/subjectController');
const { protect } = require('../middleware/auth');

router.route('/').get(protect, getSubjects).post(protect, addSubject);
router.route('/:id').delete(protect, deleteSubject);

module.exports = router;
