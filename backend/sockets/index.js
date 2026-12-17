const Y = require('yjs');
const User = require('../models/User');
const CodingRoom = require('../models/CodingRoom');
const RoomMember = require('../models/RoomMember');
const Message = require('../models/Message');
const { verifyToken } = require('../utils/token');
const { findRoomByIdentifier, checkRoomAccess } = require('../utils/roomAccess');
const { LANGUAGE_KEYS, SUPPORTED_LANGUAGES } = require('../config/languages');
const { notifyRoomMembers, setSocketIO } = require('../utils/notifications');

// roomCode -> Map<socketId, { userId, name, username }>
const activeRoomSockets = new Map();
// roomCode -> { code, language, version, dbId, ydoc }
const roomStateCache = new Map();
// roomCode -> Timeout
const persistTimers = new Map();
// userId -> Set<socketId>
const onlineUserSockets = new Map();

const createSeededYDoc = (initialCode) => {
  const ydoc = new Y.Doc();
  if (typeof initialCode === 'string' && initialCode.length > 0) {
    ydoc.getText('code').insert(0, initialCode);
  }
  return ydoc;
};

const syncTextToYDoc = (ydoc, nextCode) => {
  const ytext = ydoc.getText('code');
  const prev = ytext.toString();
  if (prev === nextCode) return null;

  let start = 0;
  const minLen = Math.min(prev.length, nextCode.length);
  while (start < minLen && prev[start] === nextCode[start]) start += 1;

  let prevEnd = prev.length;
  let nextEnd = nextCode.length;
  while (prevEnd > start && nextEnd > start && prev[prevEnd - 1] === nextCode[nextEnd - 1]) {
    prevEnd -= 1;
    nextEnd -= 1;
  }

  let capturedUpdate = null;
  const onUpdate = (upd, origin) => {
    if (origin === 'server-sync') capturedUpdate = upd;
  };
  ydoc.on('update', onUpdate);
  ydoc.transact(() => {
    if (prevEnd > start) ytext.delete(start, prevEnd - start);
    if (nextEnd > start) ytext.insert(start, nextCode.slice(start, nextEnd));
  }, 'server-sync');
  ydoc.off('update', onUpdate);
  return capturedUpdate;
};

const getOnlineUserIds = (roomCode) => {
  const socketMap = activeRoomSockets.get(roomCode);
  if (!socketMap) return new Set();
  const ids = new Set();
  for (const entry of socketMap.values()) {
    ids.add(entry.userId);
  }
  return ids;
};

const flushRoomToDB = async (roomCode) => {
  const timer = persistTimers.get(roomCode);
  if (timer) {
    clearTimeout(timer);
    persistTimers.delete(roomCode);
  }
  const cached = roomStateCache.get(roomCode);
  if (!cached) return;

  try {
    await CodingRoom.findByIdAndUpdate(cached.dbId, {
      code: cached.code,
      language: cached.language,
      version: cached.version,
    });
  } catch (err) {
    console.error(`Failed to persist room ${roomCode}:`, err.message);
  }
};

const schedulePersist = (roomCode) => {
  if (persistTimers.has(roomCode)) {
    clearTimeout(persistTimers.get(roomCode));
  }
  const timer = setTimeout(() => {
    flushRoomToDB(roomCode);
  }, 1200);
  persistTimers.set(roomCode, timer);
};

const broadcastPresence = async (io, room) => {
  const onlineIds = getOnlineUserIds(room.roomId);
  const members = await RoomMember.find({ room: room._id })
    .populate('user', 'name username avatar email')
    .sort({ joinedAt: 1 });

  const enrichedMembers = members.map((m) => {
    const uid = m.user?._id ? m.user._id.toString() : m.user.toString();
    return {
      ...m.toObject(),
      status: onlineIds.has(uid) ? 'online' : 'offline',
    };
  });

  io.to(`room:${room.roomId}`).emit('room:presence', {
    roomId: room.roomId,
    members: enrichedMembers,
    onlineUserIds: Array.from(onlineIds),
    activityHistory: (room.activityHistory || []).slice(-20).reverse(),
  });

  return enrichedMembers;
};

const setupSocketIO = (io) => {
  setSocketIO(io);

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || '';
      const rawToken =
        socket.handshake.auth?.token ||
        (authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '');

      if (!rawToken) {
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(rawToken);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      socket.joinedRooms = new Set();
      next();
    } catch (err) {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    if (!onlineUserSockets.has(userId)) {
      onlineUserSockets.set(userId, new Set());
    }
    const userSockets = onlineUserSockets.get(userId);
    const wasOffline = userSockets.size === 0;
    userSockets.add(socket.id);
    if (wasOffline) {
      io.emit('user:online', {
        userId,
        name: socket.user.name,
        username: socket.user.username,
      });
    }

    socket.on('room:join', async ({ roomId }, callback) => {
      try {
        const room = await findRoomByIdentifier(roomId);
        if (!room || !room.isActive) {
          return callback?.({ ok: false, message: 'Coding room not found.' });
        }

        const access = await checkRoomAccess(room, socket.user._id);
        if (!access.allowed) {
          return callback?.({ ok: false, message: access.reason });
        }

        const roomCode = room.roomId;
        const isCreator = room.creator.toString() === userId;

        await RoomMember.findOneAndUpdate(
          { room: room._id, user: socket.user._id },
          {
            $set: {
              status: 'online',
              lastSeenAt: new Date(),
            },
            $setOnInsert: {
              role: isCreator ? 'creator' : 'editor',
              joinedAt: new Date(),
            },
          },
          { upsert: true, new: true }
        );

        socket.join(`room:${roomCode}`);
        socket.joinedRooms.add(roomCode);

        if (!activeRoomSockets.has(roomCode)) {
          activeRoomSockets.set(roomCode, new Map());
        }
        activeRoomSockets.get(roomCode).set(socket.id, {
          userId,
          name: socket.user.name,
          username: socket.user.username,
        });

        if (!roomStateCache.has(roomCode)) {
          roomStateCache.set(roomCode, {
            dbId: room._id,
            code: room.code,
            language: room.language,
            version: room.version || 1,
            ydoc: createSeededYDoc(room.code),
          });
        }

        const latestState = roomStateCache.get(roomCode);
        const members = await broadcastPresence(io, room);
        const yjsStateB64 = Buffer.from(Y.encodeStateAsUpdate(latestState.ydoc)).toString('base64');

        socket.emit('room:sync', {
          roomId: roomCode,
          code: latestState.code,
          language: latestState.language,
          version: latestState.version,
          yjsState: yjsStateB64,
          members,
          activityHistory: (room.activityHistory || []).slice(-20).reverse(),
        });

        const memberInfo = {
          roomId: roomCode,
          userId,
          name: socket.user.name,
          username: socket.user.username,
          members,
        };
        io.to(`room:${roomCode}`).emit('room:joined', memberInfo);
        socket.to(`room:${roomCode}`).emit('room:member-joined', memberInfo);

        callback?.({
          ok: true,
          roomId: roomCode,
          code: latestState.code,
          language: latestState.language,
          version: latestState.version,
          yjsState: yjsStateB64,
        });
      } catch (err) {
        callback?.({ ok: false, message: err.message });
      }
    });

    socket.on('room:leave', async ({ roomId }) => {
      try {
        const roomCode = String(roomId || '').trim().toUpperCase();
        if (!roomCode || !socket.joinedRooms.has(roomCode)) return;

        socket.leave(`room:${roomCode}`);
        socket.joinedRooms.delete(roomCode);

        const socketMap = activeRoomSockets.get(roomCode);
        if (socketMap) {
          socketMap.delete(socket.id);
          if (socketMap.size === 0) {
            await flushRoomToDB(roomCode);
            activeRoomSockets.delete(roomCode);
            const cached = roomStateCache.get(roomCode);
            if (cached?.ydoc) cached.ydoc.destroy();
            roomStateCache.delete(roomCode);
          }
        }

        const room = await CodingRoom.findOne({ roomId: roomCode });
        if (room) {
          const stillOnline = getOnlineUserIds(roomCode).has(userId);
          if (!stillOnline) {
            await RoomMember.findOneAndUpdate(
              { room: room._id, user: socket.user._id },
              { status: 'offline', lastSeenAt: new Date() }
            );
          }
          const members = await broadcastPresence(io, room);
          const leaveInfo = {
            roomId: roomCode,
            userId,
            name: socket.user.name,
            username: socket.user.username,
            members,
          };
          io.to(`room:${roomCode}`).emit('room:left', leaveInfo);
          socket.to(`room:${roomCode}`).emit('room:member-left', leaveInfo);
        }
      } catch (err) {
        console.error('room:leave error:', err.message);
      }
    });

    socket.on('yjs:sync-request', ({ roomId }, callback) => {
      const roomCode = String(roomId || '').trim().toUpperCase();
      if (!roomCode || !socket.joinedRooms.has(roomCode)) {
        return callback?.({ ok: false, message: 'Not joined to room' });
      }
      const cached = roomStateCache.get(roomCode);
      if (!cached) {
        return callback?.({ ok: false, message: 'Room state unavailable' });
      }
      return callback?.({
        ok: true,
        roomId: roomCode,
        state: Buffer.from(Y.encodeStateAsUpdate(cached.ydoc)).toString('base64'),
        code: cached.code,
        language: cached.language,
        version: cached.version,
      });
    });

    socket.on('yjs:update', ({ roomId, update, language }) => {
      const roomCode = String(roomId || '').trim().toUpperCase();
      if (!roomCode || !socket.joinedRooms.has(roomCode) || typeof update !== 'string') return;

      const current = roomStateCache.get(roomCode);
      if (!current) return;

      try {
        const bin = Buffer.from(update, 'base64');
        Y.applyUpdate(current.ydoc, bin, socket.id);
        const nextCode = current.ydoc.getText('code').toString();
        const nextLang =
          language && LANGUAGE_KEYS.includes(language) ? language : current.language || 'javascript';

        current.code = nextCode;
        current.language = nextLang;
        current.version = (current.version || 1) + 1;

        schedulePersist(roomCode);

        const updatedBy = {
          userId,
          name: socket.user.name,
          username: socket.user.username,
        };
        socket.to(`room:${roomCode}`).emit('yjs:update', {
          roomId: roomCode,
          update,
          language: nextLang,
          version: current.version,
          updatedBy,
        });
        const codePayload = {
          roomId: roomCode,
          code: nextCode,
          language: nextLang,
          version: current.version,
          updatedBy,
        };
        socket.to(`room:${roomCode}`).emit('code:update', codePayload);
        socket.to(`room:${roomCode}`).emit('code:updated', codePayload);
      } catch (err) {
        console.error('yjs:update error:', err.message);
      }
    });

    socket.on('code:change', ({ roomId, code, language }) => {
      const roomCode = String(roomId || '').trim().toUpperCase();
      if (!roomCode || !socket.joinedRooms.has(roomCode)) return;
      if (typeof code !== 'string') return;

      const current = roomStateCache.get(roomCode);
      const nextVersion = (current?.version || 1) + 1;
      const nextLang =
        language && LANGUAGE_KEYS.includes(language)
          ? language
          : current?.language || 'javascript';

      let yjsUpdateB64 = null;
      if (current) {
        if (current.ydoc) {
          const upd = syncTextToYDoc(current.ydoc, code);
          if (upd) yjsUpdateB64 = Buffer.from(upd).toString('base64');
        }
        current.code = code;
        current.language = nextLang;
        current.version = nextVersion;
      }

      schedulePersist(roomCode);

      const updatedBy = {
        userId,
        name: socket.user.name,
        username: socket.user.username,
      };
      const payload = {
        roomId: roomCode,
        code,
        language: nextLang,
        version: nextVersion,
        updatedBy,
      };
      socket.to(`room:${roomCode}`).emit('code:update', payload);
      socket.to(`room:${roomCode}`).emit('code:updated', payload);
      if (yjsUpdateB64) {
        socket.to(`room:${roomCode}`).emit('yjs:update', {
          roomId: roomCode,
          update: yjsUpdateB64,
          language: nextLang,
          version: nextVersion,
          updatedBy,
        });
      }
    });

    socket.on('code:cursor', ({ roomId, line, column, selectionStart, selectionEnd }) => {
      const roomCode = String(roomId || '').trim().toUpperCase();
      if (!roomCode || !socket.joinedRooms.has(roomCode)) return;
      socket.to(`room:${roomCode}`).emit('code:cursor-updated', {
        roomId: roomCode,
        userId,
        name: socket.user.name,
        username: socket.user.username,
        line: Number(line) || 1,
        column: Number(column) || 1,
        selectionStart: typeof selectionStart === 'number' ? selectionStart : undefined,
        selectionEnd: typeof selectionEnd === 'number' ? selectionEnd : undefined,
      });
    });

    socket.on('code:language-change', async ({ roomId, language }) => {
      try {
        const roomCode = String(roomId || '').trim().toUpperCase();
        if (!roomCode || !socket.joinedRooms.has(roomCode)) return;
        if (!LANGUAGE_KEYS.includes(language)) return;

        const current = roomStateCache.get(roomCode);
        if (current) {
          current.language = language;
          current.version += 1;
        }

        const room = await CodingRoom.findOne({ roomId: roomCode });
        if (room) {
          room.language = language;
          room.activityHistory.push({
            user: socket.user._id,
            userName: socket.user.name,
            action: 'changed_language',
            details: `${socket.user.name} switched language to ${SUPPORTED_LANGUAGES[language]?.label || language}`,
          });
          if (room.activityHistory.length > 50) {
            room.activityHistory = room.activityHistory.slice(-50);
          }
          await room.save();

          const payload = {
            roomId: roomCode,
            language,
            updatedBy: socket.user.name,
            activityHistory: room.activityHistory.slice(-20).reverse(),
          };
          io.to(`room:${roomCode}`).emit('code:language-updated', payload);
          io.to(`room:${roomCode}`).emit('room:updated', { roomId: roomCode, language, room });
        }
      } catch (err) {
        console.error('code:language-change error:', err.message);
      }
    });

    socket.on('code:save', async ({ roomId, code, language }, callback) => {
      try {
        const roomCode = String(roomId || '').trim().toUpperCase();
        if (!roomCode || !socket.joinedRooms.has(roomCode)) {
          return callback?.({ ok: false, message: 'You are not connected to this room.' });
        }

        const room = await CodingRoom.findOne({ roomId: roomCode });
        if (!room) {
          return callback?.({ ok: false, message: 'Coding room not found.' });
        }

        if (typeof code === 'string') {
          room.code = code;
        }
        if (language && LANGUAGE_KEYS.includes(language)) {
          room.language = language;
        }
        room.version = (room.version || 1) + 1;
        room.activityHistory.push({
          user: socket.user._id,
          userName: socket.user.name,
          action: 'saved_code',
          details: `${socket.user.name} saved the code`,
        });
        if (room.activityHistory.length > 50) {
          room.activityHistory = room.activityHistory.slice(-50);
        }
        await room.save();

        const cached = roomStateCache.get(roomCode);
        if (cached) {
          if (cached.ydoc) syncTextToYDoc(cached.ydoc, room.code);
          cached.code = room.code;
          cached.language = room.language;
          cached.version = room.version;
        }

        const savedAt = new Date().toISOString();
        io.to(`room:${roomCode}`).emit('code:saved', {
          roomId: roomCode,
          code: room.code,
          language: room.language,
          version: room.version,
          savedBy: socket.user.name,
          savedAt,
          activityHistory: room.activityHistory.slice(-20).reverse(),
        });

        callback?.({ ok: true, savedAt });
      } catch (err) {
        callback?.({ ok: false, message: err.message });
      }
    });

    socket.on('typing:start', ({ roomId, context = 'editor' }) => {
      const roomCode = String(roomId || '').trim().toUpperCase();
      if (!roomCode || !socket.joinedRooms.has(roomCode)) return;
      socket.to(`room:${roomCode}`).emit('typing:update', {
        roomId: roomCode,
        userId,
        name: socket.user.name,
        context,
        isTyping: true,
      });
    });

    socket.on('typing:stop', ({ roomId, context = 'editor' }) => {
      const roomCode = String(roomId || '').trim().toUpperCase();
      if (!roomCode || !socket.joinedRooms.has(roomCode)) return;
      socket.to(`room:${roomCode}`).emit('typing:update', {
        roomId: roomCode,
        userId,
        name: socket.user.name,
        context,
        isTyping: false,
      });
    });

    socket.on('chat:send', async ({ roomId, content }, callback) => {
      try {
        const roomCode = String(roomId || '').trim().toUpperCase();
        if (!roomCode || !socket.joinedRooms.has(roomCode)) {
          return callback?.({ ok: false, message: 'Not connected to this room.' });
        }

        const trimmed = String(content || '').trim();
        if (!trimmed) {
          return callback?.({ ok: false, message: 'Message cannot be empty.' });
        }

        const room = await CodingRoom.findOne({ roomId: roomCode });
        if (!room) {
          return callback?.({ ok: false, message: 'Room not found.' });
        }

        const msg = await Message.create({
          room: room._id,
          sender: socket.user._id,
          senderName: socket.user.name,
          content: trimmed,
          type: 'text',
        });

        const populated = await msg.populate('sender', 'name username avatar');
        const msgPayload = {
          ...populated.toObject(),
          roomCode,
          roomId: roomCode,
        };

        io.to(`room:${roomCode}`).emit('chat:message', msgPayload);
        io.to(`room:${roomCode}`).emit('message:created', msgPayload);

        const onlineIds = getOnlineUserIds(roomCode);
        const members = await RoomMember.find({ room: room._id });
        const offlineMembers = members.filter(
          (m) => !onlineIds.has(m.user.toString())
        );

        if (offlineMembers.length > 0) {
          await notifyRoomMembers({
            members: offlineMembers,
            excludeUserId: socket.user._id,
            sender: socket.user._id,
            type: 'new_message',
            title: `New message in ${room.name}`,
            message: `${socket.user.name}: ${trimmed.slice(0, 80)}`,
            relatedRoom: room._id,
            relatedRoomCode: roomCode,
          });
        }

        callback?.({ ok: true, message: populated });
      } catch (err) {
        callback?.({ ok: false, message: err.message });
      }
    });

    socket.on('disconnect', async () => {
      const userSocketsSet = onlineUserSockets.get(userId);
      if (userSocketsSet) {
        userSocketsSet.delete(socket.id);
        if (userSocketsSet.size === 0) {
          onlineUserSockets.delete(userId);
          io.emit('user:offline', {
            userId,
            name: socket.user.name,
            username: socket.user.username,
          });
        }
      }

      for (const roomCode of socket.joinedRooms) {
        try {
          const socketMap = activeRoomSockets.get(roomCode);
          if (socketMap) {
            socketMap.delete(socket.id);
            if (socketMap.size === 0) {
              await flushRoomToDB(roomCode);
              activeRoomSockets.delete(roomCode);
              const cached = roomStateCache.get(roomCode);
              if (cached?.ydoc) cached.ydoc.destroy();
              roomStateCache.delete(roomCode);
            }
          }

          const room = await CodingRoom.findOne({ roomId: roomCode });
          if (room) {
            const stillOnline = getOnlineUserIds(roomCode).has(userId);
            if (!stillOnline) {
              await RoomMember.findOneAndUpdate(
                { room: room._id, user: socket.user._id },
                { status: 'offline', lastSeenAt: new Date() }
              );
            }
            const members = await broadcastPresence(io, room);
            io.to(`room:${roomCode}`).emit('room:member-left', {
              roomId: roomCode,
              userId,
              name: socket.user.name,
              username: socket.user.username,
              members,
            });
          }
        } catch (err) {
          console.error(`Disconnect cleanup error for ${roomCode}:`, err.message);
        }
      }
    });
  });
};

module.exports = { setupSocketIO };
