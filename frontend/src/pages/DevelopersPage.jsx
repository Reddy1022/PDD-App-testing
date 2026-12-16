import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  FolderGit2,
  Calendar,
  Send,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Avatar from '../components/Avatar';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const POPULAR_SKILLS = ['JavaScript', 'Python', 'React', 'Node.js', 'Java', 'C++', 'MongoDB'];

const DevelopersPage = () => {
  const { user: currentUser } = useAuth();
  const [developers, setDevelopers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('');

  // Invite modal state
  const [inviteTarget, setInviteTarget] = useState(null);
  const [myRooms, setMyRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [inviting, setInviting] = useState(false);

  const fetchDevelopers = useCallback(async () => {
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (skillFilter) params.skill = skillFilter;
      const { data } = await api.get('/users', { params });
      setDevelopers(data.developers || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load developers.');
    } finally {
      setLoading(false);
    }
  }, [search, skillFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDevelopers();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDevelopers]);

  const openInviteModal = async (dev) => {
    setInviteTarget(dev);
    try {
      const { data } = await api.get('/rooms');
      const joinable = (data.rooms || []).filter((r) => r.isCreator || r.isMember);
      setMyRooms(joinable);
      setSelectedRoomId(joinable[0]?.roomId || '');
    } catch {
      setMyRooms([]);
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!selectedRoomId || !inviteTarget) return;
    setInviting(true);
    try {
      const { data } = await api.post(`/rooms/${selectedRoomId}/invite`, {
        userId: inviteTarget._id,
      });
      toast.success(data.message);
      setInviteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send invitation.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-violet-400" />
            Explore Developers
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Discover fellow programmers by skills and invite them to collaborate in coding rooms
          </p>
        </div>

        <div className="cc-card p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search developers by name, username, bio, or programming skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="cc-input pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">Filter skill:</span>
            <button
              type="button"
              onClick={() => setSkillFilter('')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                skillFilter === ''
                  ? 'bg-violet-600 text-white'
                  : 'bg-navy-800 text-slate-300 hover:bg-navy-700'
              }`}
            >
              All
            </button>
            {POPULAR_SKILLS.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => setSkillFilter(skillFilter === skill ? '' : skill)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  skillFilter === skill
                    ? 'bg-violet-600 text-white'
                    : 'bg-navy-800 text-slate-300 hover:bg-navy-700'
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Discovering developers..." />
        ) : developers.length === 0 ? (
          <div className="cc-card p-12 text-center text-slate-400">
            No developers matched your search criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {developers.map((dev) => {
              const isSelf = dev._id === currentUser?._id;
              return (
                <div key={dev._id} className="cc-card-hover p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar user={dev} size="md" />
                        <div className="min-w-0">
                          <Link
                            to={`/developers/${dev._id}`}
                            className="text-sm font-semibold text-white hover:text-violet-300 truncate block"
                          >
                            {dev.name} {isSelf && <span className="text-xs text-violet-400">(You)</span>}
                          </Link>
                          <p className="text-xs text-slate-400 truncate">@{dev.username}</p>
                        </div>
                      </div>
                      <span className="cc-badge bg-navy-800 border border-navy-700 text-slate-300 shrink-0">
                        <FolderGit2 className="w-3 h-3 text-violet-400" />
                        {dev.projectCount || 0}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                      {dev.bio || 'Collaborating on CodeConnect.'}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {(dev.skills || []).slice(0, 5).map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-md text-[11px] bg-violet-500/15 text-violet-300 border border-violet-500/25"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-navy-800 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="w-3 h-3" />
                      {new Date(dev.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/developers/${dev._id}`}
                        className="cc-btn-secondary py-1.5 px-2.5 text-xs"
                      >
                        Profile
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => openInviteModal(dev)}
                          className="cc-btn-primary py-1.5 px-3 text-xs"
                        >
                          <Send className="w-3 h-3" />
                          Invite
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(inviteTarget)}
        onClose={() => setInviteTarget(null)}
        title={`Invite ${inviteTarget?.name || ''}`}
        subtitle="Send a real-time room invitation notification"
      >
        {myRooms.length === 0 ? (
          <div className="text-center py-4 space-y-3">
            <p className="text-sm text-slate-400">
              You don&apos;t have any active rooms yet. Create a coding room first to invite{' '}
              {inviteTarget?.name}.
            </p>
            <Link to="/rooms" className="cc-btn-primary">
              Go to Coding Rooms
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSendInvite} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Select Coding Room
              </label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="cc-input"
              >
                {myRooms.map((r) => (
                  <option key={r._id} value={r.roomId}>
                    {r.name} ({r.roomId})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="cc-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={inviting} className="cc-btn-primary">
                {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Invitation'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default DevelopersPage;
