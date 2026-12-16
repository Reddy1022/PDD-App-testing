const Project = require('../models/Project');
const CodingRoom = require('../models/CodingRoom');
const RoomMember = require('../models/RoomMember');
const Notification = require('../models/Notification');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [
      recentProjects,
      memberships,
      unreadNotifications,
      projectsForLangs,
    ] = await Promise.all([
      Project.find({
        $or: [{ owner: userId }, { collaborators: userId }],
      })
        .select('-code')
        .populate('owner', 'name username avatar')
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      RoomMember.find({ user: userId }).select('room').lean(),
      Notification.countDocuments({ recipient: userId, isRead: false }),
      Project.find({
        $or: [{ owner: userId }, { collaborators: userId }],
      })
        .select('language')
        .lean(),
    ]);

    const totalProjects = projectsForLangs.length;
    const memberRoomIds = memberships.map((m) => m.room);

    const [accessibleRooms, myRoomsCount] = await Promise.all([
      CodingRoom.find({
        isActive: true,
        $or: [
          { creator: userId },
          { _id: { $in: memberRoomIds } },
          { visibility: 'public' },
        ],
      })
        .select('-code')
        .populate('creator', 'name username avatar')
        .sort({ updatedAt: -1 })
        .limit(12)
        .lean(),
      CodingRoom.countDocuments({
        isActive: true,
        $or: [{ creator: userId }, { _id: { $in: memberRoomIds } }],
      }),
    ]);

    const onlineMembers = await RoomMember.countDocuments({
      room: { $in: accessibleRooms.map((r) => r._id) },
      status: 'online',
    });

    // Aggregate recent activity feed from user's rooms and recent projects
    const roomActivities = [];
    for (const room of accessibleRooms.slice(0, 6)) {
      for (const act of (room.activityHistory || []).slice(-4)) {
        roomActivities.push({
          id: `${room._id}-${act.action}-${act.timestamp}`,
          type: 'room',
          roomId: room.roomId,
          roomName: room.name,
          userName: act.userName,
          action: act.action,
          details: act.details,
          timestamp: act.timestamp,
        });
      }
    }

    const projectActivities = recentProjects.map((p) => ({
      id: `proj-${p._id}-${p.updatedAt}`,
      type: 'project',
      projectId: p._id,
      projectName: p.name,
      userName: p.owner?.name || req.user.name,
      action: 'updated_project',
      details: `Updated ${p.language} project "${p.name}"`,
      timestamp: p.updatedAt,
    }));

    const recentActivities = [...roomActivities, ...projectActivities]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);

    const languageCounts = projectsForLangs.reduce((acc, p) => {
      acc[p.language] = (acc[p.language] || 0) + 1;
      return acc;
    }, {});

    res.json({
      stats: {
        totalProjects,
        activeCodingRooms: accessibleRooms.length,
        myRoomsCount,
        onlineCollaborators: onlineMembers,
        unreadNotifications,
        languagesCount: Object.keys(languageCounts).length,
      },
      recentProjects,
      activeRooms: accessibleRooms.slice(0, 5),
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
};
