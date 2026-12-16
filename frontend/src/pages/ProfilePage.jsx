import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  User,
  Mail,
  Calendar,
  FolderGit2,
  Plus,
  X,
  Save,
  Loader2,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Avatar from '../components/Avatar';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ProfilePage = () => {
  const { id } = useParams();
  const { user: currentUser, setUser: setAuthUser } = useAuth();
  const isOwnProfile = !id || id === currentUser?._id;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    username: '',
    bio: '',
    avatar: '',
    skills: [],
  });
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        if (isOwnProfile) {
          const { data } = await api.get('/users/profile');
          setProfile(data.user);
          setForm({
            name: data.user.name || '',
            username: data.user.username || '',
            bio: data.user.bio || '',
            avatar: data.user.avatar || '',
            skills: data.user.skills || [],
          });
        } else {
          const { data } = await api.get(`/users/${id}`);
          setProfile(data.developer);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [id, isOwnProfile]);

  const addSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (form.skills.includes(cleaned)) {
      setSkillInput('');
      return;
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, cleaned] }));
    setSkillInput('');
  };

  const removeSkill = (skill) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', form);
      setProfile(data.user);
      setAuthUser(data.user);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      {loading ? (
        <LoadingSpinner label="Loading developer profile..." />
      ) : !profile ? (
        <div className="cc-card p-8 text-center text-slate-400">Developer profile not found.</div>
      ) : (
        <div className="space-y-6">
          {/* Header Banner Card */}
          <div className="cc-card overflow-hidden">
            <div className="h-28 bg-gradient-to-r from-violet-600/40 via-purple-600/30 to-indigo-600/30 border-b border-navy-800" />
            <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <Avatar user={profile} size="xl" status="online" className="ring-4 ring-navy-900 rounded-full" />
                <div className="pb-1">
                  <h1 className="text-2xl font-bold text-white">{profile.name}</h1>
                  <p className="text-sm text-violet-400 font-medium">@{profile.username}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="px-3 py-1.5 rounded-xl bg-navy-800 border border-navy-700 inline-flex items-center gap-1.5">
                  <FolderGit2 className="w-3.5 h-3.5 text-violet-400" />
                  {profile.projectCount || 0} Projects
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-navy-800 border border-navy-700 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-400" />
                  Joined {new Date(profile.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Overview */}
            <div className="cc-card p-6 space-y-5">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <User className="w-4 h-4 text-violet-400" />
                Developer Info
              </h2>

              <p className="text-sm text-slate-300 leading-relaxed">
                {profile.bio || 'No bio added yet.'}
              </p>

              {profile.email && (
                <div className="flex items-center gap-2 text-xs text-slate-400 pt-2 border-t border-navy-800">
                  <Mail className="w-4 h-4 text-slate-500" />
                  <span>{profile.email}</span>
                </div>
              )}

              <div className="pt-2 border-t border-navy-800">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                  Programming Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {(profile.skills || []).length === 0 ? (
                    <span className="text-xs text-slate-500">No skills listed yet.</span>
                  ) : (
                    profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="cc-badge bg-violet-500/15 text-violet-300 border border-violet-500/30"
                      >
                        {skill}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Edit Form (only on own profile) */}
            {isOwnProfile && (
              <form onSubmit={handleSave} className="lg:col-span-2 cc-card p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-navy-800 pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">Edit Profile</h2>
                    <p className="text-xs text-slate-400">
                      Update how other developers see you across CodeConnect
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="cc-input"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      className="cc-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Profile Picture URL <span className="text-slate-500">(optional)</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://avatars.githubusercontent.com/u/..."
                    value={form.avatar}
                    onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                    className="cc-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Bio</label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="cc-input resize-none"
                    placeholder="Tell other developers about your stack and interests..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Programming Skills
                  </label>
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      placeholder="Add skill (e.g. React, Python, C++, MongoDB)"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                      className="cc-input"
                    />
                    <button type="button" onClick={addSkill} className="cc-btn-secondary shrink-0">
                      <Plus className="w-4 h-4" />
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {form.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-violet-600/20 text-violet-200 border border-violet-500/35"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill)}
                          className="text-violet-300 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={saving} className="cc-btn-primary">
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ProfilePage;
