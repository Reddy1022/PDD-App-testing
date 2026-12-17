const Message = require('../models/Message');
const RoomMember = require('../models/RoomMember');
const CodingRoom = require('../models/CodingRoom');
const { findRoomByIdentifier, checkRoomAccess } = require('../utils/roomAccess');
const { notifyRoomMembers, getSocketIO } = require('../utils/notifications');

exports.getRoomMessages = async (req, res, next) => {
  try {
    const room = await findRoomByIdentifier(req.params.roomId);
    if (!room) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    const access = await checkRoomAccess(room, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ message: access.reason });
    }

    const messages = await Message.find({ room: room._id })
      .populate('sender', 'name username avatar')
      .sort({ createdAt: 1 })
      .limit(250)
      .lean();

    res.json({ messages, roomId: room.roomId });
  } catch (err) {
    next(err);
  }
};

exports.createMessage = async (req, res, next) => {
  try {
    const { roomId, content } = req.body;
    if (!roomId || !content || !String(content).trim()) {
      return res.status(400).json({ message: 'Room ID and message content are required.' });
    }

    const room = await findRoomByIdentifier(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    const access = await checkRoomAccess(room, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ message: access.reason });
    }

    const message = await Message.create({
      room: room._id,
      sender: req.user._id,
      senderName: req.user.name,
      content: String(content).trim(),
      type: 'text',
    });

    const populated = await message.populate('sender', 'name username avatar');

    const io = getSocketIO();
    if (io) {
      const msgPayload = {
        ...populated.toObject(),
        roomCode: room.roomId,
        roomId: room.roomId,
      };
      io.to(`room:${room.roomId}`).emit('chat:message', msgPayload);
      io.to(`room:${room.roomId}`).emit('message:created', msgPayload);
    }

    const members = await RoomMember.find({ room: room._id }).select('user').lean();
    await notifyRoomMembers({
      members,
      excludeUserId: req.user._id,
      sender: req.user._id,
      type: 'new_message',
      title: `New message in ${room.name}`,
      message: `${req.user.name}: ${String(content).trim().slice(0, 80)}`,
      relatedRoom: room._id,
      relatedRoomCode: room.roomId,
    });

    res.status(201).json({ message: populated });
  } catch (err) {
    next(err);
  }
};

exports.getMyMessageThreads = async (req, res, next) => {
  try {
    const memberships = await RoomMember.find({ user: req.user._id }).select('room');
    const memberRoomIds = memberships.map((m) => m.room);

    const rooms = await CodingRoom.find({
      isActive: true,
      $or: [{ _id: { $in: memberRoomIds } }, { creator: req.user._id }],
    })
      .populate('creator', 'name username avatar')
      .sort({ updatedAt: -1 });

    const threads = await Promise.all(
      rooms.map(async (room) => {
        const lastMessage = await Message.findOne({ room: room._id })
          .populate('sender', 'name username avatar')
          .sort({ createdAt: -1 });
        const messageCount = await Message.countDocuments({ room: room._id });
        const onlineCount = await RoomMember.countDocuments({
          room: room._id,
          status: 'online',
        });

        return {
          room: {
            _id: room._id,
            roomId: room.roomId,
            name: room.name,
            description: room.description,
            language: room.language,
            visibility: room.visibility,
            creator: room.creator,
          },
          lastMessage,
          messageCount,
          onlineCount,
        };
      })
    );

    threads.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt || a.room.updatedAt || 0;
      const bTime = b.lastMessage?.createdAt || b.room.updatedAt || 0;
      return new Date(bTime) - new Date(aTime);
    });

    res.json({ threads });
  } catch (err) {
    next(err);
  }
};

exports.updateMessage = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !String(content).trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty.' });
    }

    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found.' });
    }
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the sender can edit this message.' });
    }

    message.content = String(content).trim();
    await message.save();
    const populated = await message.populate('sender', 'name username avatar');

    const room = await CodingRoom.findById(message.room).select('roomId').lean();
    const io = getSocketIO();
    if (io && room?.roomId) {
      const msgPayload = {
        ...populated.toObject(),
        roomCode: room.roomId,
        roomId: room.roomId,
      };
      io.to(`room:${room.roomId}`).emit('message:updated', msgPayload);
    }

    res.json({ message: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteMessage = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found.' });
    }
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the sender can delete this message.' });
    }

    const messageId = message._id.toString();
    const room = await CodingRoom.findById(message.room).select('roomId').lean();
    await message.deleteOne();

    const io = getSocketIO();
    if (io && room?.roomId) {
      io.to(`room:${room.roomId}`).emit('message:deleted', {
        messageId,
        roomCode: room.roomId,
        roomId: room.roomId,
      });
    }

    res.json({ message: 'Message deleted.', messageId });
  } catch (err) {
    next(err);
  }
};
