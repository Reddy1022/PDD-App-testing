const Notification = require('../models/Notification');

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const getSocketIO = () => ioInstance;

const createNotification = async ({
  recipient,
  sender = null,
  type,
  title,
  message,
  relatedRoom = null,
  relatedRoomCode = '',
  relatedProject = null,
}) => {
  if (!recipient) return null;
  if (sender && recipient.toString() === sender.toString()) {
    return null;
  }

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    relatedRoom,
    relatedRoomCode,
    relatedProject,
  });

  const populated = await notification.populate('sender', 'name username avatar');

  if (ioInstance) {
    ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', populated);
  }

  return populated;
};

const notifyRoomMembers = async ({
  members,
  excludeUserId,
  sender,
  type,
  title,
  message,
  relatedRoom,
  relatedRoomCode,
}) => {
  const targets = members
    .map((m) => (m.user?._id || m.user || m).toString())
    .filter((id, idx, arr) => id !== excludeUserId.toString() && arr.indexOf(id) === idx);

  await Promise.all(
    targets.map((recipientId) =>
      createNotification({
        recipient: recipientId,
        sender,
        type,
        title,
        message,
        relatedRoom,
        relatedRoomCode,
      })
    )
  );
};

module.exports = {
  setSocketIO,
  getSocketIO,
  createNotification,
  notifyRoomMembers,
};
