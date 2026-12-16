const crypto = require('crypto');
const User = require('../models/User');
const Project = require('../models/Project');
const CodingRoom = require('../models/CodingRoom');
const { signToken } = require('../utils/token');
const { createNotification } = require('../utils/notifications');

const sanitizeUsername = (raw) =>
  String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 24);

const buildUniqueUsername = async (nameOrEmail, preferredUsername) => {
  const baseCandidate =
    sanitizeUsername(preferredUsername) ||
    sanitizeUsername(String(nameOrEmail || 'dev').split('@')[0]) ||
    'developer';

  const base = baseCandidate.length >= 3 ? baseCandidate : `${baseCandidate}dev`;
  let candidate = base;
  let counter = 1;
  while (await User.exists({ username: candidate })) {
    candidate = `${base.slice(0, 22)}${counter}`;
    counter += 1;
  }
  return candidate;
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, username } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    if (username) {
      const cleaned = sanitizeUsername(username);
      if (cleaned.length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 valid characters.' });
      }
      const existingUsername = await User.findOne({ username: cleaned });
      if (existingUsername) {
        return res.status(409).json({ message: 'This username is already taken.' });
      }
    }

    const finalUsername = await buildUniqueUsername(name || normalizedEmail, username);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      username: finalUsername,
      password: String(password),
    });

    // Fulfill any pending email room invitations sent before this user registered
    const pendingRooms = await CodingRoom.find({ invitedEmails: normalizedEmail });
    await Promise.all(
      pendingRooms.map(async (room) => {
        if (!room.invitedUsers.some((id) => id.toString() === user._id.toString())) {
          room.invitedUsers.push(user._id);
        }
        room.invitedEmails = room.invitedEmails.filter((e) => e !== normalizedEmail);
        await room.save();
        await createNotification({
          recipient: user._id,
          sender: room.creator,
          type: 'room_invite',
          title: 'Coding Room Invitation',
          message: `You were invited to collaborate in "${room.name}" (${room.roomId}).`,
          relatedRoom: room._id,
          relatedRoomCode: room.roomId,
        });
      })
    );

    const token = signToken(user._id);
    res.status(201).json({
      token,
      user: user.toPublicProfile(0),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email/username and password are required.' });
    }

    const identifier = String(email).trim().toLowerCase().replace(/^@/, '');
    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid email/username or password.' });
    }

    const now = new Date();
    user.lastActiveAt = now;
    await User.updateOne({ _id: user._id }, { $set: { lastActiveAt: now } });

    const projectCount = await Project.countDocuments({ owner: user._id });
    const token = signToken(user._id);

    res.json({
      token,
      user: user.toPublicProfile(projectCount),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const projectCount = await Project.countDocuments({ owner: req.user._id });
    res.json({
      user: req.user.toPublicProfile(projectCount),
    });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Please provide your registered email address.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset token has been generated.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const payload = {
      message: 'Password reset token generated. Use it within 15 minutes to set a new password.',
    };

    if (process.env.NODE_ENV !== 'production') {
      payload.resetToken = rawToken;
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ message: 'Reset token and new password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const hashedToken = crypto.createHash('sha256').update(String(token).trim()).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired password reset token.' });
    }

    user.password = String(password);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(String(currentPassword)))) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = String(newPassword);
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};
