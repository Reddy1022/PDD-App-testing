const mongoose = require('mongoose');
const CodingRoom = require('../models/CodingRoom');
const RoomMember = require('../models/RoomMember');
const User = require('../models/User');

const extractRoomIdentifier = (raw) => {
  if (!raw) return '';
  let value = String(raw).trim();
  const match = value.match(/\/rooms\/([^/?#]+)/i);
  if (match && match[1]) {
    value = match[1].trim();
  }
  return value;
};

const findRoomByIdentifier = async (identifier) => {
  const trimmed = extractRoomIdentifier(identifier);
  if (!trimmed) return null;
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    const byId = await CodingRoom.findById(trimmed);
    if (byId) return byId;
  }
  return CodingRoom.findOne({ roomId: trimmed.toUpperCase() });
};

const checkRoomAccess = async (room, userId, { allowByRoomCodeJoin = false } = {}) => {
  if (!room) {
    return { allowed: false, reason: 'Room not found', membership: null };
  }

  const uid = userId.toString();
  const isCreator = room.creator.toString() === uid;
  const membership = await RoomMember.findOne({ room: room._id, user: userId });

  if (room.visibility === 'public') {
    return { allowed: true, isCreator, membership };
  }

  const isInvited = (room.invitedUsers || []).some((id) => id.toString() === uid);
  if (isCreator || membership || isInvited || allowByRoomCodeJoin) {
    return { allowed: true, isCreator, membership };
  }

  if (room.invitedEmails && room.invitedEmails.length > 0) {
    const userDoc = await User.findById(userId).select('email');
    if (userDoc && room.invitedEmails.includes(userDoc.email.toLowerCase())) {
      return { allowed: true, isCreator, membership };
    }
  }

  return {
    allowed: false,
    reason: 'Access denied. This is a private room; ask the creator for an invite or join using the Room ID.',
    membership: null,
  };
};

module.exports = {
  findRoomByIdentifier,
  checkRoomAccess,
};
