const User = require('../models/User');
const Project = require('../models/Project');
const RoomMember = require('../models/RoomMember');

exports.getProfile = async (req, res, next) => {
  try {
    const [projectCount, roomCount] = await Promise.all([
      Project.countDocuments({ owner: req.user._id }),
      RoomMember.countDocuments({ user: req.user._id }),
    ]);

    res.json({
      user: {
        ...req.user.toPublicProfile(projectCount),
        roomCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, username, bio, skills, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (name !== undefined) {
      if (!String(name).trim() || String(name).trim().length < 2) {
        return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
      }
      user.name = String(name).trim();
    }

    if (username !== undefined) {
      const cleaned = String(username).trim().toLowerCase();
      if (!/^[a-z0-9_.-]{3,30}$/.test(cleaned)) {
        return res.status(400).json({
          message: 'Username must be 3-30 characters (lowercase letters, numbers, _, ., -).',
        });
      }
      const existing = await User.findOne({ username: cleaned, _id: { $ne: user._id } });
      if (existing) {
        return res.status(409).json({ message: 'Username is already taken.' });
      }
      user.username = cleaned;
    }

    if (bio !== undefined) {
      user.bio = String(bio).trim().slice(0, 500);
    }

    if (skills !== undefined) {
      const parsedSkills = Array.isArray(skills)
        ? skills
        : String(skills)
            .split(',')
            .map((s) => s.trim());
      user.skills = [...new Set(parsedSkills.map((s) => String(s).trim()).filter(Boolean))].slice(
        0,
        20
      );
    }

    if (avatar !== undefined) {
      user.avatar = String(avatar).trim();
    }

    await user.save();
    const projectCount = await Project.countDocuments({ owner: user._id });

    res.json({
      user: user.toPublicProfile(projectCount),
      message: 'Profile updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

exports.exploreDevelopers = async (req, res, next) => {
  try {
    const { search = '', skill = '' } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { username: regex }, { bio: regex }, { skills: regex }];
    }

    if (skill && String(skill).trim()) {
      const escapedSkill = String(skill).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.skills = new RegExp(escapedSkill, 'i');
    }

    const users = await User.find(filter).sort({ lastActiveAt: -1, createdAt: -1 }).limit(60);
    const userIds = users.map((u) => u._id);

    const projectCounts = await Project.aggregate([
      { $match: { owner: { $in: userIds } } },
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(projectCounts.map((p) => [p._id.toString(), p.count]));

    const developers = users.map((u) => {
      const pub = u.toPublicProfile(countMap.get(u._id.toString()) || 0);
      delete pub.email;
      return pub;
    });

    res.json({ developers });
  } catch (err) {
    next(err);
  }
};

exports.getDeveloperById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Developer not found.' });
    }

    const projectCount = await Project.countDocuments({ owner: user._id });
    const pub = user.toPublicProfile(projectCount);
    if (user._id.toString() !== req.user._id.toString()) {
      delete pub.email;
    }

    res.json({ developer: pub });
  } catch (err) {
    next(err);
  }
};
