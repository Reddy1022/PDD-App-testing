import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderGit2,
  Code2,
  Users,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  X,
  Wifi,
  WifiOff,
  TerminalSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import NotificationBell from '../components/NotificationBell';
import Avatar from '../components/Avatar';

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Projects', to: '/projects', icon: FolderGit2 },
  { label: 'Coding Rooms', to: '/rooms', icon: Code2 },
  { label: 'Explore Developers', to: '/developers', icon: Users },
  { label: 'Messages', to: '/messages', icon: MessageSquare },
  { label: 'Settings', to: '/settings', icon: Settings },
];

const DashboardLayout = ({ children, fullHeight = false }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('cc_token');
    navigate('/login', { replace: true });
    setTimeout(() => logout(), 0);
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-navy-900 border-r border-navy-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-navy-800">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-glow-sm">
              <TerminalSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white">
                Code<span className="text-violet-400">Connect</span>
              </span>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold -mt-1">
                Collab IDE
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/25 to-purple-600/10 text-white border border-violet-500/35 shadow-glow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-navy-800/70 border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-navy-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-navy-950/60 border border-navy-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">Realtime Engine</span>
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                connected ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {connected ? 'Live' : 'Syncing'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-navy-900/70 backdrop-blur-md border-b border-navy-800 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-navy-800 border border-navy-700 text-slate-300 hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs text-slate-400">
                Collaborative Development Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-navy-800/70 border border-navy-700 hover:border-violet-500/40 transition-all"
            >
              <Avatar user={user} size="sm" status="online" />
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-white leading-tight">{user?.name}</p>
                <p className="text-[11px] text-slate-400 leading-tight">@{user?.username}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className={fullHeight ? 'flex-1 flex flex-col overflow-hidden' : 'flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto'}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
