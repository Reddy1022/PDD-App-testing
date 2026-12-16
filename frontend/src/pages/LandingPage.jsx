import { Link } from 'react-router-dom';
import {
  TerminalSquare,
  Code2,
  Users,
  Zap,
  Play,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  FolderGit2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: Code2,
    title: 'Real-Time Monaco Editor',
    desc: 'Collaborate simultaneously with syntax highlighting, formatting, auto-save, and multi-language support.',
    color: 'text-violet-400 bg-violet-500/15 border-violet-500/30',
  },
  {
    icon: Play,
    title: 'Cloud Code Execution',
    desc: 'Compile and execute Python, Java, C, C++, and JavaScript securely via Judge0 with custom stdin & diagnostics.',
    color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  },
  {
    icon: MessageSquare,
    title: 'Room-Scoped Live Chat',
    desc: 'Instant team discussions, typing indicators, and persistent MongoDB message history per coding room.',
    color: 'text-sky-400 bg-sky-500/15 border-sky-500/30',
  },
  {
    icon: Users,
    title: 'Presence & Invitations',
    desc: 'Public or private rooms, shareable Room IDs and invite links, online member tracking, and live notifications.',
    color: 'text-purple-400 bg-purple-500/15 border-purple-500/30',
  },
  {
    icon: FolderGit2,
    title: 'Project Management',
    desc: 'Organize, edit, search, download, and launch saved projects directly into live collaborative rooms.',
    color: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  },
  {
    icon: ShieldCheck,
    title: 'JWT & Room Access Control',
    desc: 'Bcrypt password hashing, rate-limited APIs, creator-only room controls, and sandboxed code execution.',
    color: 'text-rose-400 bg-rose-500/15 border-rose-500/30',
  },
];

const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 relative overflow-hidden">
      {/* Ambient gradients */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] rounded-full bg-purple-600/15 blur-[130px]" />
      </div>

      {/* Navbar */}
      <header className="relative z-10 border-b border-navy-800/80 bg-navy-950/70 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-glow-sm">
              <TerminalSquare className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">
              Code<span className="text-violet-400">Connect</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="cc-btn-primary">
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="cc-btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="cc-btn-primary">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Real-Time Collaborative IDE for Engineering Teams
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Code Together in{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400">
                Real Time
              </span>
              , Anywhere.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              CodeConnect unites a synchronized Monaco Editor, instant Socket.IO presence, room-scoped
              team chat, cloud program execution via Judge0, and MongoDB project persistence in one
              sleek developer workspace.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="cc-btn-primary px-6 py-3 text-base"
              >
                {isAuthenticated ? 'Launch Workspace' : 'Create Free Account'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={isAuthenticated ? '/rooms' : '/login'}
                className="cc-btn-secondary px-6 py-3 text-base"
              >
                <Zap className="w-4 h-4 text-violet-400" />
                {isAuthenticated ? 'Browse Coding Rooms' : 'Sign In to Room'}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-navy-800/80 max-w-md">
              <div>
                <p className="text-xl font-bold text-white">7+</p>
                <p className="text-xs text-slate-400">Languages</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white">&lt;50ms</p>
                <p className="text-xs text-slate-400">Socket.IO Sync</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white">Judge0</p>
                <p className="text-xs text-slate-400">Sandboxed Run</p>
              </div>
            </div>
          </div>

          {/* Code preview card */}
          <div className="lg:col-span-6">
            <div className="cc-card bg-navy-900/95 border-navy-700 shadow-glow overflow-hidden">
              <div className="px-4 py-3 bg-navy-950/90 border-b border-navy-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs font-mono text-slate-400">
                    Room CC-9X4K2M · collaborative-api.py
                  </span>
                </div>
                <span className="cc-badge bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  3 online
                </span>
              </div>

              <div className="p-5 font-mono text-xs sm:text-sm space-y-1.5 text-slate-300 bg-navy-900/60">
                <p>
                  <span className="text-purple-400">def</span>{' '}
                  <span className="text-sky-300">merge_intervals</span>(intervals):
                </p>
                <p className="pl-4">
                  intervals.sort(key=<span className="text-purple-400">lambda</span> x: x[
                  <span className="text-amber-300">0</span>])
                </p>
                <p className="pl-4">merged = [intervals[0]]</p>
                <p className="pl-4">
                  <span className="text-purple-400">for</span> start, end{' '}
                  <span className="text-purple-400">in</span> intervals[1:]:
                </p>
                <p className="pl-8">
                  <span className="text-purple-400">if</span> start &lt;= merged[-1][1]:
                </p>
                <p className="pl-12 bg-violet-500/15 border-l-2 border-violet-400 py-0.5 rounded-r">
                  merged[-1][1] = <span className="text-sky-300">max</span>(merged[-1][1], end)
                  <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-violet-600 text-white">
                    Maya editing
                  </span>
                </p>
                <p className="pl-8">
                  <span className="text-purple-400">else</span>:
                </p>
                <p className="pl-12">merged.append([start, end])</p>
                <p className="pl-4">
                  <span className="text-purple-400">return</span> merged
                </p>
              </div>

              <div className="px-4 py-3 bg-navy-950 border-t border-navy-800 flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-mono">✓ Output: [[1, 6], [8, 10], [15, 18]]</span>
                <span className="text-slate-500">0.03s · Judge0</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Everything Required for Modern Pair & Team Coding
          </h2>
          <p className="text-sm sm:text-base text-slate-400 mt-3">
            Built with React, Vite, Monaco Editor, Node.js, Express, Socket.IO, MongoDB, and Judge0.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="cc-card-hover p-6 space-y-3">
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${feat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
