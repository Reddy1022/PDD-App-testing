import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TerminalSquare, Mail, KeyRound, Lock, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const ForgotPasswordPage = () => {
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [devHintToken, setDevHintToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      toast.success(data.message);
      if (data.resetToken) {
        setDevHintToken(data.resetToken);
        setToken(data.resetToken);
      }
      setStep('reset');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to initiate password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!token.trim() || password.length < 6) {
      toast.error('Provide a valid reset token and a password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token: token.trim(),
        password,
      });
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed. Token may be invalid or expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md cc-card p-7 sm:p-8 shadow-2xl">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
            <TerminalSquare className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-white">
            Code<span className="text-violet-400">Connect</span>
          </span>
        </Link>

        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white">
            {step === 'request' ? 'Reset your password' : 'Set a new password'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {step === 'request'
              ? 'Enter your email to generate a secure reset token'
              : 'Enter your reset token and choose a new password'}
          </p>
        </div>

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="alex@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="cc-input pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="w-full cc-btn-primary py-3">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating token...
                </>
              ) : (
                'Send Reset Token'
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {devHintToken && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Development Reset Token Issued</p>
                  <p className="font-mono break-all mt-1 text-emerald-200">{devHintToken}</p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Reset Token</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Paste reset token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="cc-input pl-10 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="cc-input pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="w-full cc-btn-primary py-3">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Resetting password...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between text-sm">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
          {step === 'request' && (
            <button
              type="button"
              onClick={() => setStep('reset')}
              className="text-violet-400 hover:text-violet-300 text-xs font-medium"
            >
              Already have a token?
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
