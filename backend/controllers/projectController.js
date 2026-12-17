const Project = require('../models/Project');
const { LANGUAGE_KEYS, SUPPORTED_LANGUAGES } = require('../config/languages');
const { createNotification, getSocketIO } = require('../utils/notifications');

const emitProjectEvent = (projectOrPayload, eventName, payload) => {
  const io = getSocketIO();
  if (!io || !projectOrPayload) return;
  const targets = new Set();
  const ownerId = projectOrPayload.owner?._id || projectOrPayload.owner;
  if (ownerId) targets.add(ownerId.toString());
  for (const col of projectOrPayload.collaborators || []) {
    const cid = col?._id || col;
    if (cid) targets.add(cid.toString());
  }
  for (const uid of targets) {
    io.to(`user:${uid}`).emit(eventName, payload);
  }
};

exports.getProjects = async (req, res, next) => {
  try {
    const { search = '', language = '' } = req.query;
    const filter = {
      $or: [{ owner: req.user._id }, { collaborators: req.user._id }],
    };

    if (language && LANGUAGE_KEYS.includes(language)) {
      filter.language = language;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [{ $or: [{ name: regex }, { description: regex }] }];
    }

    const projects = await Project.find(filter)
      .populate('owner', 'name username avatar')
      .populate('lastModifiedBy', 'name username')
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ projects });
  } catch (err) {
    next(err);
  }
};

exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name username email avatar')
      .populate('collaborators', 'name username avatar')
      .populate('lastModifiedBy', 'name username');

    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const uid = req.user._id.toString();
    const isOwner = project.owner._id.toString() === uid;
    const isCollaborator = project.collaborators.some((c) => c._id.toString() === uid);

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: 'You do not have access to this project.' });
    }

    res.json({ project });
  } catch (err) {
    next(err);
  }
};

exports.createProject = async (req, res, next) => {
  try {
    const { name, description = '', language = 'javascript', code } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Project name is required.' });
    }

    const selectedLanguage = LANGUAGE_KEYS.includes(language) ? language : 'javascript';
    const initialCode =
      typeof code === 'string'
        ? code
        : SUPPORTED_LANGUAGES[selectedLanguage]?.starterCode || '';

    const project = await Project.create({
      name: String(name).trim(),
      description: String(description).trim(),
      language: selectedLanguage,
      code: initialCode,
      owner: req.user._id,
      lastModifiedBy: req.user._id,
    });

    const populated = await project.populate('owner', 'name username avatar');
    emitProjectEvent(populated, 'project:created', { project: populated });
    res.status(201).json({ project: populated });
  } catch (err) {
    next(err);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const uid = req.user._id.toString();
    const isOwner = project.owner.toString() === uid;
    const isCollaborator = project.collaborators.some((c) => c.toString() === uid);

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: 'You do not have permission to edit this project.' });
    }

    const { name, description, language, code } = req.body;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: 'Project name cannot be empty.' });
      }
      project.name = String(name).trim();
    }
    if (description !== undefined) {
      project.description = String(description).trim();
    }
    if (language !== undefined) {
      if (!LANGUAGE_KEYS.includes(language)) {
        return res.status(400).json({ message: 'Unsupported programming language.' });
      }
      project.language = language;
    }
    if (code !== undefined) {
      project.code = String(code);
    }

    project.lastModifiedBy = req.user._id;
    await project.save();

    if (!isOwner) {
      await createNotification({
        recipient: project.owner,
        sender: req.user._id,
        type: 'project_update',
        title: 'Project Updated',
        message: `${req.user.name} updated project "${project.name}".`,
        relatedProject: project._id,
      });
    }

    const populated = await Project.findById(project._id)
      .populate('owner', 'name username avatar')
      .populate('lastModifiedBy', 'name username');

    emitProjectEvent(populated, 'project:updated', { project: populated });
    res.json({ project: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the project owner can delete this project.' });
    }

    const snapshot = { owner: project.owner, collaborators: project.collaborators };
    const deletedId = project._id.toString();
    await project.deleteOne();
    emitProjectEvent(snapshot, 'project:deleted', { projectId: deletedId });
    res.json({ message: 'Project deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
