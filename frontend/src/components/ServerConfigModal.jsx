import { useState } from 'react';
import { Server, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import {
  getCustomServerUrl,
  getDefaultMobileServerUrl,
  isNativeApp,
  setCustomServerUrl,
} from '../services/serverConfig';

const ServerConfigModal = ({ isOpen, onClose }) => {
  const defaultMobile = getDefaultMobileServerUrl();
  const [url, setUrl] = useState(() => getCustomServerUrl() || (isNativeApp() ? defaultMobile : ''));
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState(null); // null | { ok: boolean, message: string }

  const handleTestAndSave = async (e) => {
    e.preventDefault();
    const cleaned = url.trim().replace(/\/+$/, '');
    if (!cleaned) {
      setCustomServerUrl('');
      toast.success('Reset to default server connection');
      onClose();
      return;
    }

    if (!/^https?:\/\/.+/i.test(cleaned)) {
      toast.error('URL must start with http:// or https://');
      return;
    }

    setTesting(true);
    setStatus(null);
    try {
      const res = await fetch(`${cleaned}/api/health`, {
        headers: { 'bypass-tunnel-reminder': 'true' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setCustomServerUrl(cleaned);
      setStatus({ ok: true, message: `Connected to ${data.service || 'CodeConnect API'}` });
      toast.success('Backend server URL saved!');
    } catch (err) {
      setStatus({
        ok: false,
        message: `Could not reach ${cleaned}/api/health (${err.message}). Saving anyway if you want to retry.`,
      });
      setCustomServerUrl(cleaned);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Backend Server Connection"
      subtitle="Point the app to your laptop Wi-Fi IP or deployed HTTPS backend URL"
    >
      <form onSubmit={handleTestAndSave} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Backend Server URL
          </label>
          <div className="relative">
            <Server className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              placeholder={defaultMobile}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="cc-input pl-10 font-mono text-xs"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
            Example for same Wi-Fi/hotspot: <span className="font-mono text-violet-300">{defaultMobile}</span>
            <br />
            Example for public internet: <span className="font-mono text-violet-300">https://your-app.onrender.com</span>
          </p>
        </div>

        {status && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
              status.ok
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border border-amber-500/30 text-amber-200'
            }`}
          >
            {status.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        <div className="flex justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setUrl('');
              setCustomServerUrl('');
              setStatus(null);
              toast.success('Reset to default server');
            }}
            className="cc-btn-secondary text-xs"
          >
            Reset Default
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="cc-btn-secondary">
              Close
            </button>
            <button type="submit" disabled={testing} className="cc-btn-primary">
              {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Test & Save'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default ServerConfigModal;
