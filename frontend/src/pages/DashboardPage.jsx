import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  Code2,
  Users,
  Bell,
  Plus,
  LogIn,
  ArrowRight,
  Clock,
  Activity,
  Sparkles,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { LANGUAGES, LANGUAGE_LIST } from '../services/languages';

const DashboardPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    stats: {
      totalProjects: 0,
      activeCodingRooms: 0,
      onlineCollaborators: 0,
      unreadNotifications: 0,
    },
    recentProjects: [],
    activeRooms: [],
    recentActivities: [],
  });

  // Modals
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [showCreateProject, setShowCreateProject] = useState(false);

  const [roomForm, setRoomForm] = useState({
    name: '',
    description: '',
    visibility: 'public',
    language: 'javascript',
  });
  const [joinRoomId, setJoinRoomId] = useState('');
  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
    language: 'javascript',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => fetchDashboard();
    socket.on('room:created', refresh);
    socket.on('room:updated', refresh);
    socket.on('room:deleted', refresh);
    socket.on('project:created', refresh);
    socket.on('project:updated', refresh);
    socket.on('project:deleted', refresh);
    return () => {
      socket.off('room:created', refresh);
      socket.off('room:updated', refresh);
      socket.off('room:deleted', refresh);
      socket.off('project:created', refresh);
      socket.off('project:updated', refresh);
      socket.off('project:deleted', refresh);
    };
  }, [socket, fetchDashboard]);

  const handleQuickCreateRoom = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/rooms', roomForm);
      toast.success(`Room ${res.data.room.roomId} created!`);
      setShowCreateRoom(false);
      navigate(`/rooms/${res.data.room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickJoinRoom = async (e) => {
    e.preventDefault();
    if (!joinRoomId.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/rooms/join', { roomId: joinRoomId.trim() });
      toast.success(`Joined room ${res.data.room.roomId}`);
      setShowJoinRoom(false);
      navigate(`/rooms/${res.data.room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Room not found.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickCreateProject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/projects', projectForm);
      toast.success('Project created!');
      setShowCreateProject(false);
      navigate(`/projects/${res.data.project._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create project.');
    } finally {
      setSubmitting(false);
    }
  };

  const statCards = [
    {
      label: 'Total Projects',
      value: data.stats.totalProjects,
      icon: FolderGit2,
      accent: 'text-violet-400 bg-violet-500/15 border-violet-500/30',
      link: '/projects',
    },
    {
      label: 'Active Coding Rooms',
      value: data.stats.activeCodingRooms,
      icon: Code2,
      accent: 'text-sky-400 bg-sky-500/15 border-sky-500/30',
      link: '/rooms',
    },
    {
      label: 'Online Collaborators',
      value: data.stats.onlineCollaborators,
      icon: Users,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
      link: '/developers',
    },
    {
      label: 'Unread Notifications',
      value: data.stats.unreadNotifications,
      icon: Bell,
      accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
      link: '/messages',
    },
  ];

  return (
    <DashboardLayout>
      {loading ? (
        <LoadingSpinner label="Loading your developer dashboard..." />
      ) : (
        <div className="space-y-8">
          {/* Welcome Banner */}
          <div className="cc-card p-6 sm:p-8 bg-gradient-to-br from-navy-900 via-navy-900 to-violet-950/40 border-violet-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 bg-violet-500/15 border border-violet-500/30 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                Developer Command Center
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Welcome back, {user?.name?.split(' ')[0] || 'Developer'}
              </h1>
              <p className="text-sm text-slate-400 max-w-2xl">
                Launch a real-time coding room, jump into an existing session by ID, or manage your
                saved programming projects.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCreateRoom(true)}
                className="cc-btn-primary"
              >
                <Plus className="w-4 h-4" />
                Quick Create Room
              </button>
              <button
                type="button"
                onClick={() => setShowJoinRoom(true)}
                className="cc-btn-secondary"
              >
                <LogIn className="w-4 h-4 text-violet-400" />
                Join Room
              </button>
              <button
                type="button"
                onClick={() => setShowCreateProject(true)}
                className="cc-btn-secondary"
              >
                <FolderGit2 className="w-4 h-4 text-sky-400" />
                Create Project
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.label} to={card.link} className="cc-card-hover p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-400">{card.label}</p>
                    <p className="text-3xl font-bold text-white mt-1.5">{card.value}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${card.accent}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Recent Projects + Recent Activities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Recent Projects */}
            <div className="lg:col-span-7 cc-card p-6 flex flex-col">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-semibold text-white">Recent Projects</h2>
                  <p className="text-xs text-slate-400">Your latest saved codebases</p>
                </div>
                <Link
                  to="/projects"
                  className="text-xs font-medium text-violet-400 hover:text-violet-300 inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data.recentProjects.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-slate-400">You haven&apos;t created any projects yet.</p>
                  <button
                    type="button"
                    onClick={() => setShowCreateProject(true)}
                    className="cc-btn-primary text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Your First Project
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.recentProjects.map((project) => {
                    const lang = LANGUAGES[project.language] || LANGUAGES.javascript;
                    return (
                      <Link
                        key={project._id}
                        to={`/projects/${project._id}`}
                        className="flex items-center justify-between p-4 rounded-xl bg-navy-950/60 border border-navy-800 hover:border-violet-500/40 transition-all group"
                      >
                        <div className="min-w-0 pr-4">
                          <div className="flex items-center gap-2.5">
                            <h3 className="text-sm font-semibold text-white group-hover:text-violet-300 truncate">
                              {project.name}
                            </h3>
                            <span className={`cc-badge ${lang.badgeColor}`}>{lang.label}</span>
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-1">
                            {project.description || 'No description'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock className="w-3 h-3" />
                            {new Date(project.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Activities */}
            <div className="lg:col-span-5 cc-card p-6 flex flex-col">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-violet-400" />
                    Recent Activities
                  </h2>
                  <p className="text-xs text-slate-400">Live updates from rooms &amp; projects</p>
                </div>
              </div>

              {data.recentActivities.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Activity will appear here once you create a project or join a coding room.
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {data.recentActivities.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-xl bg-navy-950/60 border border-navy-800 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-200">{act.details}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {act.roomId ? `Room ${act.roomId}` : act.projectName} ·{' '}
                          {new Date(act.timestamp).toLocaleString()}
                        </p>
                      </div>
                      {act.roomId && (
                        <Link
                          to={`/rooms/${act.roomId}`}
                          className="text-[11px] font-medium text-violet-400 hover:text-violet-300 shrink-0"
                        >
                          Open
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Create Room Modal */}
      <Modal
        isOpen={showCreateRoom}
        onClose={() => setShowCreateRoom(false)}
        title="Quick Create Coding Room"
        subtitle="Generate a unique Room ID and collaborate in real time"
      >
        <form onSubmit={handleQuickCreateRoom} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Room Name</label>
            <input
              type="text"
              required
              placeholder="Algorithm Practice Session"
              value={roomForm.name}
              onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
              className="cc-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              rows={2}
              placeholder="What are you building together?"
              value={roomForm.description}
              onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
              className="cc-input resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Language</label>
              <select
                value={roomForm.language}
                onChange={(e) => setRoomForm({ ...roomForm, language: e.target.value })}
                className="cc-input"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Visibility</label>
              <select
                value={roomForm.visibility}
                onChange={(e) => setRoomForm({ ...roomForm, visibility: e.target.value })}
                className="cc-input"
              >
                <option value="public">Public Room</option>
                <option value="private">Private Room</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreateRoom(false)} className="cc-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cc-btn-primary">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create & Enter'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Join Room Modal */}
      <Modal
        isOpen={showJoinRoom}
        onClose={() => setShowJoinRoom(false)}
        title="Join Coding Room"
        subtitle="Enter an existing Room ID (e.g. CC-8F3K9A)"
      >
        <form onSubmit={handleQuickJoinRoom} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Room ID</label>
            <input
              type="text"
              required
              placeholder="CC-XXXXXX"
              value={joinRoomId}
              onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
              className="cc-input font-mono uppercase"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowJoinRoom(false)} className="cc-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cc-btn-primary">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join Room'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Project Modal */}
      <Modal
        isOpen={showCreateProject}
        onClose={() => setShowCreateProject(false)}
        title="Create New Project"
        subtitle="Save source code and open it anytime or in a collaborative room"
      >
        <form onSubmit={handleQuickCreateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Project Name</label>
            <input
              type="text"
              required
              placeholder="Binary Search Tree Visualizer"
              value={projectForm.name}
              onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
              className="cc-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Language</label>
            <select
              value={projectForm.language}
              onChange={(e) => setProjectForm({ ...projectForm, language: e.target.value })}
              className="cc-input"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              rows={2}
              placeholder="Brief overview of your project"
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
              className="cc-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateProject(false)}
              className="cc-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="cc-btn-primary">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default DashboardPage;
