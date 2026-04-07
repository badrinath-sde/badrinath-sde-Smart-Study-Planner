const express = require('express');
const router = express.Router();
const { generateTest, evaluateTest, getTestHistory } = require('../controllers/testController');
const { protect } = require('../middleware/auth');

router.post('/generate', protect, generateTest);
router.post('/evaluate', protect, evaluateTest);
router.get('/history', protect, getTestHistory);

module.exports = router;
