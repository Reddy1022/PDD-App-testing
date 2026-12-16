import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings, Lock, Sliders, UserCheck, Loader2, ArrowRight, Server } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import ServerConfigModal from '../components/ServerConfigModal';
import api from '../services/api';
import { useEditorPreferences } from '../hooks/useEditorPreferences';

const SettingsPage = () => {
  const { prefs, updatePref } = useEditorPreferences();
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-violet-400" />
            Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Customize your Monaco editor preferences and account security
          </p>
        </div>

        <div className="cc-card p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Developer Profile</h2>
              <p className="text-xs text-slate-400">
                Manage your display name, username, bio, avatar, and programming skills
              </p>
            </div>
          </div>
          <Link to="/profile" className="cc-btn-secondary">
            Edit Profile
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="cc-card p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Backend Server URL</h2>
              <p className="text-xs text-slate-400">
                Change the API &amp; Socket.IO server address for mobile APK or remote testing
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setShowServerModal(true)} className="cc-btn-secondary">
            Configure
          </button>
        </div>

        {/* Monaco Editor Preferences */}
        <div className="cc-card p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-navy-800 pb-3">
            <Sliders className="w-4 h-4 text-violet-400" />
            <h2 className="text-base font-semibold text-white">Editor Preferences</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Font Size (px)
              </label>
              <select
                value={prefs.fontSize}
                onChange={(e) => {
                  updatePref('fontSize', Number(e.target.value));
                  toast.success('Editor font size updated');
                }}
                className="cc-input"
              >
                {[12, 13, 14, 15, 16, 18].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}px
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Tab Size</label>
              <select
                value={prefs.tabSize}
                onChange={(e) => {
                  updatePref('tabSize', Number(e.target.value));
                  toast.success('Tab size updated');
                }}
                className="cc-input"
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.autoSave}
                onChange={(e) => {
                  updatePref('autoSave', e.target.checked);
                  toast.success(`Auto-save ${e.target.checked ? 'enabled' : 'disabled'}`);
                }}
                className="rounded border-navy-600 bg-navy-950 text-violet-600 focus:ring-violet-500"
              />
              Enable Real-Time Auto-Save
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.minimap}
                onChange={(e) => updatePref('minimap', e.target.checked)}
                className="rounded border-navy-600 bg-navy-950 text-violet-600 focus:ring-violet-500"
              />
              Show Monaco Minimap
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.wordWrap === 'on'}
                onChange={(e) => updatePref('wordWrap', e.target.checked ? 'on' : 'off')}
                className="rounded border-navy-600 bg-navy-950 text-violet-600 focus:ring-violet-500"
              />
              Word Wrap
            </label>
          </div>
        </div>

        {/* Security / Change Password */}
        <form onSubmit={handlePasswordChange} className="cc-card p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-navy-800 pb-3">
            <Lock className="w-4 h-4 text-violet-400" />
            <h2 className="text-base font-semibold text-white">Change Password</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="cc-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="cc-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="cc-input"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingPassword} className="cc-btn-primary">
              {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      <ServerConfigModal isOpen={showServerModal} onClose={() => setShowServerModal(false)} />
    </DashboardLayout>
  );
};

export default SettingsPage;
