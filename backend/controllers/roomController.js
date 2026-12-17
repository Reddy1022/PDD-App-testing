const CodingRoom = require('../models/CodingRoom');
const RoomMember = require('../models/RoomMember');
const Message = require('../models/Message');
const Project = require('../models/Project');
const User = require('../models/User');
const { LANGUAGE_KEYS, SUPPORTED_LANGUAGES } = require('../config/languages');
const { generateUniqueRoomId } = require('../utils/roomId');
const { findRoomByIdentifier, checkRoomAccess } = require('../utils/roomAccess');
const { createNotification, notifyRoomMembers, getSocketIO } = require('../utils/notifications');
const { sendRoomInviteEmail } = require('../utils/mailer');

const enrichRooms = async (rooms, currentUserId) => {
  if (!rooms.length) return [];
  const roomIds = rooms.map((r) => r._id);
  const members = await RoomMember.find({ room: { $in: roomIds } })
    .populate('user', 'name username avatar')
    .lean();

  const memberMap = new Map();
  for (const m of members) {
    const key = m.room.toString();
    if (!memberMap.has(key)) memberMap.set(key, []);
    memberMap.get(key).push(m);
  }

  return rooms.map((room) => {
    const list = memberMap.get(room._id.toString()) || [];
    const onlineCount = list.filter((m) => m.status === 'online').length;
    const isMember = list.some((m) => m.user && m.user._id.toString() === currentUserId.toString());
    const creatorId = room.creator?._id ? room.creator._id.toString() : room.creator.toString();

    return {
      ...(typeof room.toObject === 'function' ? room.toObject() : room),
      memberCount: list.length,
      onlineCount,
      isMember,
      isCreator: creatorId === currentUserId.toString(),
      membersPreview: list.slice(0, 5).map((m) => ({
        user: m.user,
        role: m.role,
        status: m.status,
      })),
    };
  });
};

exports.createRoom = async (req, res, next) => {
  try {
    const {
      name,
      description = '',
      visibility = 'public',
      language = 'javascript',
      projectId = null,
      code,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Room name is required.' });
    }

    let selectedLanguage = LANGUAGE_KEYS.includes(language) ? language : 'javascript';
    let initialCode =
      typeof code === 'string'
        ? code
        : SUPPORTED_LANGUAGES[selectedLanguage]?.starterCode || '';
    let linkedProject = null;

    if (projectId) {
      const project = await Project.findById(projectId);
      if (project) {
        const uid = req.user._id.toString();
        const canUse =
          project.owner.toString() === uid ||
          project.collaborators.some((c) => c.toString() === uid);
        if (canUse) {
          selectedLanguage = project.language;
          initialCode = project.code;
          linkedProject = project._id;
        }
      }
    }

    const roomId = await generateUniqueRoomId();
    const roomVisibility = visibility === 'private' ? 'private' : 'public';

    const room = await CodingRoom.create({
      roomId,
      name: String(name).trim(),
      description: String(description).trim(),
      creator: req.user._id,
      visibility: roomVisibility,
      language: selectedLanguage,
      code: initialCode,
      activeProject: linkedProject,
      activityHistory: [
        {
          user: req.user._id,
          userName: req.user.name,
          action: 'created_room',
          details: `Created ${roomVisibility} room (${selectedLanguage})`,
        },
      ],
    });

    await RoomMember.create({
      room: room._id,
      user: req.user._id,
      role: 'creator',
      status: 'online',
      lastSeenAt: new Date(),
    });

    const populated = await CodingRoom.findById(room._id).populate(
      'creator',
      'name username avatar'
    );
    const [enriched] = await enrichRooms([populated], req.user._id);

    const io = getSocketIO();
    if (io) {
      if (roomVisibility === 'public') {
        io.emit('room:created', { room: enriched });
      } else {
        io.to(`user:${req.user._id.toString()}`).emit('room:created', { room: enriched });
      }
    }

    res.status(201).json({ room: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getRooms = async (req, res, next) => {
  try {
    const { search = '', visibility = '' } = req.query;
    const memberships = await RoomMember.find({ user: req.user._id }).select('room');
    const memberRoomIds = memberships.map((m) => m.room);

    const accessFilter = {
      $or: [
        { visibility: 'public' },
        { creator: req.user._id },
        { _id: { $in: memberRoomIds } },
        { invitedUsers: req.user._id },
        { invitedEmails: req.user.email },
      ],
    };

    const query = { isActive: true, $and: [accessFilter] };

    if (visibility === 'public' || visibility === 'private') {
      query.visibility = visibility;
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$and.push({
        $or: [{ name: regex }, { description: regex }, { roomId: regex }],
      });
    }

    const rooms = await CodingRoom.find(query)
      .populate('creator', 'name username avatar')
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    const enriched = await enrichRooms(rooms, req.user._id);
    res.json({ rooms: enriched });
  } catch (err) {
    next(err);
  }
};

exports.joinRoom = async (req, res, next) => {
  try {
    const { roomId } = req.body;
    if (!roomId || !String(roomId).trim()) {
      return res.status(400).json({ message: 'Room ID is required to join a room.' });
    }

    const room = await findRoomByIdentifier(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: 'Coding room not found. Check the Room ID and try again.' });
    }

    const isCreator = room.creator.toString() === req.user._id.toString();
    let member = await RoomMember.findOne({ room: room._id, user: req.user._id }).select('_id').lean();
    const isNewMember = !member;

    if (!member) {
      member = await RoomMember.create({
        room: room._id,
        user: req.user._id,
        role: isCreator ? 'creator' : 'editor',
        status: 'online',
        lastSeenAt: new Date(),
      });
    } else {
      await RoomMember.updateOne(
        { _id: member._id },
        { $set: { status: 'online', lastSeenAt: new Date() } }
      );
    }

    if (isNewMember) {
      room.activityHistory.push({
        user: req.user._id,
        userName: req.user.name,
        action: 'joined_room',
        details: `${req.user.name} joined the room`,
      });
      if (room.activityHistory.length > 50) {
        room.activityHistory = room.activityHistory.slice(-50);
      }
      await room.save();

      const allMembers = await RoomMember.find({ room: room._id });
      await notifyRoomMembers({
        members: allMembers,
        excludeUserId: req.user._id,
        sender: req.user._id,
        type: 'member_joined',
        title: 'New Room Member',
        message: `${req.user.name} joined coding room "${room.name}" (${room.roomId}).`,
        relatedRoom: room._id,
        relatedRoomCode: room.roomId,
      });
    }

    const io = getSocketIO();
    const [members, populatedRoom] = await Promise.all([
      RoomMember.find({ room: room._id })
        .populate('user', 'name username avatar email')
        .sort({ joinedAt: 1 })
        .lean(),
      CodingRoom.findById(room._id)
        .populate('creator', 'name username avatar email')
        .lean(),
    ]);

    if (io) {
      const presencePayload = {
        roomId: room.roomId,
        members,
        activityHistory: room.activityHistory.slice(-20).reverse(),
      };
      io.to(`room:${room.roomId}`).emit('room:presence', presencePayload);
      const joinPayload = {
        roomId: room.roomId,
        userId: req.user._id.toString(),
        name: req.user.name,
        username: req.user.username,
        members,
      };
      io.to(`room:${room.roomId}`).emit('room:joined', joinPayload);
      io.to(`room:${room.roomId}`).emit('room:member-joined', joinPayload);
      if (populatedRoom.visibility === 'public') {
        io.emit('room:updated', { roomId: room.roomId, room: populatedRoom });
      }
    }

    res.json({
      room: populatedRoom,
      members,
    });
  } catch (err) {
    next(err);
  }
};

exports.getRoomById = async (req, res, next) => {
  try {
    const room = await findRoomByIdentifier(req.params.id);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    const access = await checkRoomAccess(room, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ message: access.reason });
    }

    const populatedRoom = await CodingRoom.findById(room._id)
      .populate('creator', 'name username avatar email')
      .populate('activeProject', 'name language');

    const members = await RoomMember.find({ room: room._id })
      .populate('user', 'name username avatar email')
      .sort({ joinedAt: 1 });

    res.json({
      room: populatedRoom,
      members,
      isCreator: room.creator.toString() === req.user._id.toString(),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateRoom = async (req, res, next) => {
  try {
    const room = await findRoomByIdentifier(req.params.id);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    const access = await checkRoomAccess(room, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ message: access.reason });
    }

    const { code, language, description, name, manualSave } = req.body;

    if (name !== undefined && room.creator.toString() === req.user._id.toString()) {
      room.name = String(name).trim() || room.name;
    }
    if (description !== undefined && room.creator.toString() === req.user._id.toString()) {
      room.description = String(description).trim();
    }
    if (language !== undefined) {
      if (!LANGUAGE_KEYS.includes(language)) {
        return res.status(400).json({ message: 'Unsupported programming language.' });
      }
      if (room.language !== language) {
        room.language = language;
        room.activityHistory.push({
          user: req.user._id,
          userName: req.user.name,
          action: 'changed_language',
          details: `Switched language to ${SUPPORTED_LANGUAGES[language]?.label || language}`,
        });
      }
    }
    if (typeof code === 'string') {
      room.code = code;
      room.version += 1;
    }

    if (manualSave) {
      room.activityHistory.push({
        user: req.user._id,
        userName: req.user.name,
        action: 'saved_code',
        details: `${req.user.name} saved the workspace code`,
      });
    }

    if (room.activityHistory.length > 50) {
      room.activityHistory = room.activityHistory.slice(-50);
    }

    await room.save();

    const io = getSocketIO();
    if (io) {
      if (manualSave) {
        io.to(`room:${room.roomId}`).emit('code:saved', {
          roomId: room.roomId,
          code: room.code,
          language: room.language,
          version: room.version,
          savedBy: req.user.name,
          savedAt: new Date().toISOString(),
          activityHistory: room.activityHistory.slice(-20).reverse(),
        });
      }
      if (typeof code === 'string') {
        const codePayload = {
          roomId: room.roomId,
          code: room.code,
          language: room.language,
          version: room.version,
          updatedBy: { userId: req.user._id.toString(), name: req.user.name, username: req.user.username },
        };
        io.to(`room:${room.roomId}`).emit('code:updated', codePayload);
      }
      io.to(`room:${room.roomId}`).emit('room:updated', {
        roomId: room.roomId,
        room,
        language: room.language,
      });
    }

    if (manualSave) {
      const members = await RoomMember.find({ room: room._id });
      await notifyRoomMembers({
        members,
        excludeUserId: req.user._id,
        sender: req.user._id,
        type: 'collaboration',
        title: 'Room Code Saved',
        message: `${req.user.name} saved changes in "${room.name}" (${room.roomId}).`,
        relatedRoom: room._id,
        relatedRoomCode: room.roomId,
      });
    }

    res.json({ room });
  } catch (err) {
    next(err);
  }
};

exports.leaveRoom = async (req, res, next) => {
  try {
    const room = await findRoomByIdentifier(req.params.id);
    if (!room) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    const isCreator = room.creator.toString() === req.user._id.toString();

    if (isCreator) {
      await RoomMember.findOneAndUpdate(
        { room: room._id, user: req.user._id },
        { status: 'offline', lastSeenAt: new Date() }
      );
    } else {
      await RoomMember.findOneAndDelete({ room: room._id, user: req.user._id });
    }

    room.activityHistory.push({
      user: req.user._id,
      userName: req.user.name,
      action: 'left_room',
      details: `${req.user.name} left the room`,
    });
    if (room.activityHistory.length > 50) {
      room.activityHistory = room.activityHistory.slice(-50);
    }
    await room.save();

    const io = getSocketIO();
    if (io) {
      const members = await RoomMember.find({ room: room._id })
        .populate('user', 'name username avatar email')
        .sort({ joinedAt: 1 });
      io.to(`room:${room.roomId}`).emit('room:presence', {
        roomId: room.roomId,
        members,
        activityHistory: room.activityHistory.slice(-20).reverse(),
      });
      const leavePayload = {
        roomId: room.roomId,
        userId: req.user._id.toString(),
        name: req.user.name,
        username: req.user.username,
        members,
      };
      io.to(`room:${room.roomId}`).emit('room:left', leavePayload);
      io.to(`room:${room.roomId}`).emit('room:member-left', leavePayload);
    }

    res.json({ message: 'Left coding room successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.inviteToRoom = async (req, res, next) => {
  try {
    const room = await findRoomByIdentifier(req.params.id);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    const access = await checkRoomAccess(room, req.user._id);
    if (!access.allowed) {
      return res.status(403).json({ message: access.reason });
    }

    const { userId, identifier, inviteUrl } = req.body;
    let targetUser = null;
    const cleaned = identifier ? String(identifier).trim().toLowerCase().replace(/^@/, '') : '';
    const fallbackBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
    const finalInviteUrl = inviteUrl || `${fallbackBase}/rooms/${room.roomId}`;

    if (userId) {
      targetUser = await User.findById(userId);
    } else if (cleaned) {
      targetUser = await User.findOne({
        $or: [{ email: cleaned }, { username: cleaned }],
      });
    }

    if (!targetUser) {
      const isEmail = /^\S+@\S+\.\S+$/.test(cleaned);
      if (isEmail) {
        if (cleaned === req.user.email.toLowerCase()) {
          return res.status(400).json({ message: 'You cannot invite yourself.' });
        }

        if (!room.invitedEmails.includes(cleaned)) {
          room.invitedEmails.push(cleaned);
          room.activityHistory.push({
            user: req.user._id,
            userName: req.user.name,
            action: 'invited_member',
            details: `${req.user.name} invited ${cleaned}`,
          });
          await room.save();
        }

        let emailResult = { sent: false };
        try {
          emailResult = await sendRoomInviteEmail({
            toEmail: cleaned,
            inviterName: req.user.name,
            roomName: room.name,
            roomId: room.roomId,
            inviteUrl: finalInviteUrl,
          });
        } catch (mailErr) {
          return res.status(502).json({
            message: `Pending invite saved, but SMTP email failed: ${mailErr.message}`,
          });
        }

        return res.json({
          pendingEmailInvite: true,
          emailSent: emailResult.sent,
          email: cleaned,
          roomId: room.roomId,
          message: emailResult.sent
            ? `Invitation email sent to ${cleaned}!`
            : `Pending access saved for ${cleaned}, but automatic email is not configured on the server. Click "Send via Gmail" below to email the invite.`,
        });
      }

      return res.status(404).json({
        message: 'No registered developer found with that username. Enter their email address or share the invite link.',
      });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot invite yourself.' });
    }

    const alreadyInvited = (room.invitedUsers || []).some(
      (id) => id.toString() === targetUser._id.toString()
    );
    if (!alreadyInvited) {
      room.invitedUsers.push(targetUser._id);
    }

    room.activityHistory.push({
      user: req.user._id,
      userName: req.user.name,
      action: 'invited_member',
      details: `${req.user.name} invited ${targetUser.name} (@${targetUser.username})`,
    });
    await room.save();

    const io = getSocketIO();
    if (io) {
      io.to(`user:${targetUser._id.toString()}`).emit('room:created', { room });
    }

    await createNotification({
      recipient: targetUser._id,
      sender: req.user._id,
      type: 'room_invite',
      title: 'Coding Room Invitation',
      message: `${req.user.name} invited you to collaborate in "${room.name}" (${room.roomId}).`,
      relatedRoom: room._id,
      relatedRoomCode: room.roomId,
    });

    let emailSent = false;
    if (targetUser.email) {
      try {
        const mailRes = await sendRoomInviteEmail({
          toEmail: targetUser.email,
          inviterName: req.user.name,
          roomName: room.name,
          roomId: room.roomId,
          inviteUrl: finalInviteUrl,
        });
        emailSent = mailRes.sent;
      } catch {
        // Non-fatal: in-app notification is already delivered
      }
    }

    res.json({
      emailSent,
      message: emailSent
        ? `In-app notification and email sent to ${targetUser.name} (@${targetUser.username}).`
        : `In-app notification sent to ${targetUser.name} (@${targetUser.username}).`,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteRoom = async (req, res, next) => {
  try {
    const room = await findRoomByIdentifier(req.params.id);
    if (!room) {
      return res.status(404).json({ message: 'Coding room not found.' });
    }

    if (room.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the room creator can delete this coding room.' });
    }

    const roomCode = room.roomId;
    const wasPublic = room.visibility === 'public';
    const audienceIds = [room.creator, ...(room.invitedUsers || [])]
      .filter(Boolean)
      .map((id) => id.toString());

    await Promise.all([
      RoomMember.deleteMany({ room: room._id }),
      Message.deleteMany({ room: room._id }),
      room.deleteOne(),
    ]);

    const io = getSocketIO();
    if (io) {
      const delPayload = { roomId: roomCode, deletedBy: req.user.name };
      io.to(`room:${roomCode}`).emit('room:deleted', delPayload);
      if (wasPublic) {
        io.emit('room:deleted', delPayload);
      } else {
        for (const uid of new Set(audienceIds)) {
          io.to(`user:${uid}`).emit('room:deleted', delPayload);
        }
      }
    }

    res.json({ message: 'Coding room deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
