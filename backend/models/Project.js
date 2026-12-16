const mongoose = require('mongoose');
const { LANGUAGE_KEYS, SUPPORTED_LANGUAGES } = require('../config/languages');

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    language: {
      type: String,
      enum: LANGUAGE_KEYS,
      default: 'javascript',
      required: true,
    },
    code: {
      type: String,
      default: function () {
        return SUPPORTED_LANGUAGES[this.language]?.starterCode || '';
      },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    collaborators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, updatedAt: -1 });
projectSchema.index({ collaborators: 1, updatedAt: -1 });
projectSchema.index(
  { name: 'text', description: 'text' },
  { language_override: 'textSearchLang' }
);

module.exports = mongoose.model('Project', projectSchema);
