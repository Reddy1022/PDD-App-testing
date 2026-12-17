const express = require('express');
const {
  getRoomMessages,
  createMessage,
  getMyMessageThreads,
  updateMessage,
  deleteMessage,
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/threads/me', getMyMessageThreads);
router.get('/:roomId', getRoomMessages);
router.post('/', createMessage);
router.put('/:id', updateMessage);
router.delete('/:id', deleteMessage);

module.exports = router;
