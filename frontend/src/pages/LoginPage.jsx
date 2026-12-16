import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { TerminalSquare, Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, Server } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import ServerConfigModal from '../components/ServerConfigModal';
import api from '../services/api';
import { getApiBaseUrl } from '../services/serverConfig';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);
  const [serverReachable, setServerReachable] = useState(null); // null | true | false
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    let active = true;
    const checkServer = async () => {
      try {
        await api.get('/health');
        if (active) setServerReachable(true);
      } catch {
        if (active) setServerReachable(false);
      }
    };
    checkServer();
    const onUrlChange = () => checkServer();
    window.addEventListener('cc:server-url-changed', onUrlChange);
    return () => {
      active = false;
      window.removeEventListener('cc:server-url-changed', onUrlChange);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email or username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('Signed in successfully');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (!err.response) {
        toast.error(
          `Cannot reach server (${getApiBaseUrl()}). Connect to the same Wi-Fi/hotspot or tap Configure Backend Server URL.`
        );
      } else {
        toast.error(err.response?.data?.message || 'Invalid credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 left-0 w-96 h-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-purple-600/15 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md cc-card p-7 sm:p-8 shadow-2xl">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-glow-sm">
            <TerminalSquare className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-white">
            Code<span className="text-violet-400">Connect</span>
          </span>
        </Link>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white">Welcome back</h1>
          <p className="text-sm text-slate-400 mt-1">Sign in to access your coding rooms</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Email or Username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="alex@gmail.com or alex_dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="cc-input pl-10"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs text-violet-400 hover:text-violet-300 font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="cc-input pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="w-full cc-btn-primary py-3 mt-2">
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-400 mt-6">
          New to CodeConnect?{' '}
          <Link
            to="/register"
            state={location.state}
            className="text-violet-400 hover:text-violet-300 font-medium"
          >
            Create an account
          </Link>
        </p>

        <div className="mt-4 pt-4 border-t border-navy-800/80 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setShowServerModal(true)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-violet-300 transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                serverReachable === true
                  ? 'bg-emerald-400'
                  : serverReachable === false
                  ? 'bg-rose-400'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
            <Server className="w-3.5 h-3.5" />
            {serverReachable === false
              ? 'Server unreachable — Tap to configure URL'
              : 'Configure Backend Server URL'}
          </button>
        </div>
      </div>

      <ServerConfigModal isOpen={showServerModal} onClose={() => setShowServerModal(false)} />
    </div>
  );
};

export default LoginPage;
