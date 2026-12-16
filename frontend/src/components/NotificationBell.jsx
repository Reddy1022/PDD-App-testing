import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Users, MessageSquare, FolderGit2, Sparkles, ArrowRight } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

const typeIconMap = {
  room_invite: <Sparkles className="w-4 h-4 text-violet-400" />,
  member_joined: <Users className="w-4 h-4 text-emerald-400" />,
  new_message: <MessageSquare className="w-4 h-4 text-sky-400" />,
  project_update: <FolderGit2 className="w-4 h-4 text-amber-400" />,
  collaboration: <Sparkles className="w-4 h-4 text-purple-400" />,
};

const formatRelativeTime = (dateStr) => {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }
    setOpen(false);
    if (item.relatedRoomCode) {
      navigate(`/rooms/${item.relatedRoomCode}`);
    } else if (item.relatedProject) {
      navigate(`/projects/${item.relatedProject}`);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2.5 rounded-xl bg-navy-800/80 border border-navy-700 text-slate-300 hover:text-white hover:border-violet-500/40 transition-all"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-violet-600 text-white text-[11px] font-bold flex items-center justify-center shadow-glow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 cc-card bg-navy-900 border-navy-700 shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-navy-800">
            <div>
              <h4 className="text-sm font-semibold text-white">Notifications</h4>
              <p className="text-xs text-slate-400">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-navy-800/70">
            {notifications.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                No notifications yet. Join or invite developers to a coding room!
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-navy-800/70 transition-colors ${
                    !n.isRead ? 'bg-violet-600/10' : ''
                  }`}
                >
                  <div className="mt-0.5 p-2 rounded-lg bg-navy-800 border border-navy-700 shrink-0">
                    {typeIconMap[n.type] || <Bell className="w-4 h-4 text-slate-400" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-white truncate">{n.title}</p>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{n.message}</p>
                    {n.relatedRoomCode && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-400 mt-1">
                        Open room {n.relatedRoomCode}
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-violet-500 mt-2 shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
