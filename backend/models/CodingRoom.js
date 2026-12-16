const mongoose = require('mongoose');
const { LANGUAGE_KEYS, SUPPORTED_LANGUAGES } = require('../config/languages');

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    userName: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    details: {
      type: String,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const codingRoomSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Room name is required'],
      trim: true,
      minlength: [2, 'Room name must be at least 2 characters'],
      maxlength: [80, 'Room name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true,
    },
    invitedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    invitedEmails: {
      type: [String],
      default: [],
    },
    language: {
      type: String,
      enum: LANGUAGE_KEYS,
      default: 'javascript',
    },
    code: {
      type: String,
      default: function () {
        return SUPPORTED_LANGUAGES[this.language]?.starterCode || '';
      },
    },
    version: {
      type: Number,
      default: 1,
    },
    activeProject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    activityHistory: {
      type: [activitySchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

codingRoomSchema.index({ visibility: 1, updatedAt: -1 });
codingRoomSchema.index({ isActive: 1, updatedAt: -1 });
codingRoomSchema.index({ isActive: 1, visibility: 1, updatedAt: -1 });

module.exports = mongoose.model('CodingRoom', codingRoomSchema);
