import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2,
  Plus,
  Search,
  LogIn,
  Copy,
  Trash2,
  Users,
  Lock,
  Globe,
  ArrowRight,
  Loader2,
  Link as LinkIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LANGUAGES, LANGUAGE_LIST } from '../services/languages';

const CodingRoomsPage = () => {
  const [rooms, setRooms] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [tab, setTab] = useState('all'); // 'all' | 'mine'

  const [joinId, setJoinId] = useState('');
  const [joining, setJoining] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    visibility: 'public',
    language: 'javascript',
    projectId: '',
  });
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const navigate = useNavigate();
  const { socket } = useSocket();

  const fetchRooms = useCallback(async () => {
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (visibilityFilter) params.visibility = visibilityFilter;
      const { data } = await api.get('/rooms', { params });
      setRooms(data.rooms || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load coding rooms.');
    } finally {
      setLoading(false);
    }
  }, [search, visibilityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRooms();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchRooms]);

  useEffect(() => {
    api
      .get('/projects')
      .then((res) => setProjects(res.data.projects || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    const onRoomCreated = ({ room }) => {
      if (!room) return;
      setRooms((prev) =>
        prev.some((r) => r.roomId === room.roomId || r._id === room._id) ? prev : [room, ...prev]
      );
    };
    const onRoomUpdated = ({ room }) => {
      if (!room) return;
      setRooms((prev) =>
        prev.map((r) => (r.roomId === room.roomId || r._id === room._id ? { ...r, ...room } : r))
      );
    };
    const onRoomDeleted = ({ roomId }) => {
      if (!roomId) return;
      setRooms((prev) => prev.filter((r) => r.roomId !== roomId));
    };

    socket.on('room:created', onRoomCreated);
    socket.on('room:updated', onRoomUpdated);
    socket.on('room:deleted', onRoomDeleted);
    return () => {
      socket.off('room:created', onRoomCreated);
      socket.off('room:updated', onRoomUpdated);
      socket.off('room:deleted', onRoomDeleted);
    };
  }, [socket]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    setCreating(true);
    try {
      const payload = {
        ...createForm,
        projectId: createForm.projectId || undefined,
      };
      const { data } = await api.post('/rooms', payload);
      toast.success(`Room ${data.room.roomId} created!`);
      setShowCreate(false);
      navigate(`/rooms/${data.room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create coding room.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!joinId.trim()) return;
    setJoining(true);
    try {
      const { data } = await api.post('/rooms/join', { roomId: joinId.trim() });
      toast.success(`Joined room ${data.room.roomId}`);
      navigate(`/rooms/${data.room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not join room.');
    } finally {
      setJoining(false);
    }
  };

  const handleEnterRoom = async (room) => {
    try {
      if (!room.isMember) {
        await api.post('/rooms/join', { roomId: room.roomId });
      }
      navigate(`/rooms/${room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not enter room.');
    }
  };

  const handleCopyInviteLink = async (roomId) => {
    const url = `${window.location.origin}/rooms/${roomId}`;
    await navigator.clipboard.writeText(url);
    toast.success(`Invitation link copied for ${roomId}`);
  };

  const handleDeleteRoom = async (room) => {
    if (!window.confirm(`Delete coding room "${room.name}" (${room.roomId}) permanently?`)) {
      return;
    }
    setDeletingId(room._id);
    try {
      await api.delete(`/rooms/${room._id}`);
      setRooms((prev) => prev.filter((r) => r._id !== room._id));
      toast.success('Coding room deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete room.');
    } finally {
      setDeletingId(null);
    }
  };

  const displayedRooms =
    tab === 'mine' ? rooms.filter((r) => r.isMember || r.isCreator) : rooms;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Code2 className="w-6 h-6 text-violet-400" />
              Coding Rooms
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Create collaborative rooms, join by Room ID, and code together in real time
            </p>
          </div>
          <button type="button" onClick={() => setShowCreate(true)} className="cc-btn-primary">
            <Plus className="w-4 h-4" />
            Create Room
          </button>
        </div>

        {/* Join by ID + Search */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={handleJoinByCode} className="lg:col-span-5 cc-card p-4 flex gap-2">
            <input
              type="text"
              placeholder="Enter Room ID (e.g. CC-8F3K9A)"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value.toUpperCase())}
              className="cc-input font-mono uppercase"
            />
            <button type="submit" disabled={joining || !joinId.trim()} className="cc-btn-primary shrink-0">
              {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              Join
            </button>
          </form>

          <div className="lg:col-span-7 cc-card p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search rooms by name, description, or Room ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="cc-input pl-10"
              />
            </div>
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              className="cc-input sm:w-40"
            >
              <option value="">All Visibility</option>
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-navy-800 pb-3">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              tab === 'all'
                ? 'bg-violet-600 text-white'
                : 'bg-navy-900 text-slate-400 hover:text-white'
            }`}
          >
            All Accessible Rooms ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              tab === 'mine'
                ? 'bg-violet-600 text-white'
                : 'bg-navy-900 text-slate-400 hover:text-white'
            }`}
          >
            My Joined Rooms ({rooms.filter((r) => r.isMember || r.isCreator).length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading coding rooms..." />
        ) : displayedRooms.length === 0 ? (
          <div className="cc-card p-12 text-center space-y-3">
            <Code2 className="w-10 h-10 text-violet-400 mx-auto opacity-80" />
            <h3 className="text-lg font-semibold text-white">No coding rooms found</h3>
            <p className="text-sm text-slate-400">
              Create a new coding room or enter a Room ID above to join an active session.
            </p>
            <button type="button" onClick={() => setShowCreate(true)} className="cc-btn-primary">
              <Plus className="w-4 h-4" />
              Create Coding Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedRooms.map((room) => {
              const lang = LANGUAGES[room.language] || LANGUAGES.javascript;
              return (
                <div key={room._id} className="cc-card-hover p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30 font-semibold">
                            {room.roomId}
                          </span>
                          <span
                            className={`cc-badge ${
                              room.visibility === 'private'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {room.visibility === 'private' ? (
                              <Lock className="w-3 h-3" />
                            ) : (
                              <Globe className="w-3 h-3" />
                            )}
                            {room.visibility}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-white mt-2 line-clamp-1">
                          {room.name}
                        </h3>
                      </div>
                      <span className={`cc-badge shrink-0 ${lang.badgeColor}`}>{lang.label}</span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                      {room.description || 'Collaborative programming workspace.'}
                    </p>

                    <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                      <span>Creator: {room.creator?.name || 'Unknown'}</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-violet-400" />
                        {room.memberCount || 1} members ·{' '}
                        <span className="text-emerald-400">{room.onlineCount || 0} online</span>
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-navy-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyInviteLink(room.roomId)}
                        className="p-2 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-navy-800 transition-colors"
                        title="Copy invitation link"
                      >
                        <LinkIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(room.roomId);
                          toast.success(`Copied Room ID ${room.roomId}`);
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
                        title="Copy Room ID"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      {room.isCreator && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRoom(room)}
                          disabled={deletingId === room._id}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete room (creator only)"
                        >
                          {deletingId === room._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleEnterRoom(room)}
                      className="cc-btn-primary py-1.5 px-3.5 text-xs"
                    >
                      Enter Room
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Room Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Coding Room"
        subtitle="Set up a synchronized workspace and invite developers"
      >
        <form onSubmit={handleCreateRoom} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Room Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Distributed Graph Algorithms"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              className="cc-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              rows={2}
              placeholder="Describe the session goal or problem statement"
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className="cc-input resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Language</label>
              <select
                value={createForm.language}
                onChange={(e) => setCreateForm({ ...createForm, language: e.target.value })}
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
                value={createForm.visibility}
                onChange={(e) => setCreateForm({ ...createForm, visibility: e.target.value })}
                className="cc-input"
              >
                <option value="public">Public (Visible in directory)</option>
                <option value="private">Private (Invite / Room ID only)</option>
              </select>
            </div>
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Load From Saved Project <span className="text-slate-500">(optional)</span>
              </label>
              <select
                value={createForm.projectId}
                onChange={(e) => setCreateForm({ ...createForm, projectId: e.target.value })}
                className="cc-input"
              >
                <option value="">Start with language template</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({LANGUAGES[p.language]?.label || p.language})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="cc-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="cc-btn-primary">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create & Launch'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default CodingRoomsPage;
