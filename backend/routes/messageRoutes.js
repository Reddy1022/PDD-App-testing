const express = require('express');
const {
  getRoomMessages,
  createMessage,
  getMyMessageThreads,
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/threads/me', getMyMessageThreads);
router.get('/:roomId', getRoomMessages);
router.post('/', createMessage);

module.exports = router;
