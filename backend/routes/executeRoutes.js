const express = require('express');
const { executeCode } = require('../controllers/executeController');
const { protect } = require('../middleware/auth');
const { executeLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/', protect, executeLimiter, executeCode);

module.exports = router;
