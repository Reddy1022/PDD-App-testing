const express = require('express');
const {
  createRoom,
  getRooms,
  joinRoom,
  getRoomById,
  updateRoom,
  leaveRoom,
  inviteToRoom,
  deleteRoom,
} = require('../controllers/roomController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.route('/').get(getRooms).post(createRoom);
router.post('/join', joinRoom);
router.post('/:id/leave', leaveRoom);
router.post('/:id/invite', inviteToRoom);
router.route('/:id').get(getRoomById).put(updateRoom).delete(deleteRoom);

module.exports = router;
