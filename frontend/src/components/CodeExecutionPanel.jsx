import { useState } from 'react';
import {
  Play,
  Terminal,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { LANGUAGES } from '../services/languages';

const CodeExecutionPanel = ({ code, language, compact = false }) => {
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const langInfo = LANGUAGES[language] || LANGUAGES.javascript;

  const handleRun = async () => {
    if (!langInfo.executable) {
      toast.success('Live preview refreshed below');
      return;
    }

    if (!code || !code.trim()) {
      toast.error('Write some code before running.');
      return;
    }

    setRunning(true);
    setErrorMsg('');
    try {
      const { data } = await api.post(
        '/execute',
        {
          language,
          sourceCode: code,
          stdin,
        },
        { timeout: 30000 }
      );
      setResult(data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to execute program.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setRunning(false);
    }
  };

  if (!langInfo.executable) {
    const htmlContent =
      language === 'css'
        ? `<!DOCTYPE html><html><head><style>${code}</style></head><body><h1>CSS Live Preview</h1><p>Styled element preview for CodeConnect.</p><button>Sample Button</button></body></html>`
        : code;

    return (
      <div className="flex flex-col h-full bg-navy-950 border-t border-navy-800">
        <div className="flex items-center justify-between px-4 py-2.5 bg-navy-900 border-b border-navy-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Eye className="w-4 h-4 text-violet-400" />
            Live {langInfo.label} Sandbox Preview
          </div>
          <span className="text-[11px] text-slate-400">
            Sandboxed iframe preview (Judge0 executes C, C++, Java, Python, JS)
          </span>
        </div>
        <iframe
          title="HTML/CSS Live Preview"
          sandbox=""
          srcDoc={htmlContent}
          className="w-full flex-1 min-h-[180px] bg-white"
        />
      </div>
    );
  }

  const isAccepted = result?.status?.id === 3;
  const hasCompileError = Boolean(result?.compileOutput);
  const hasRuntimeError = Boolean(result?.stderr);

  return (
    <div className="flex flex-col h-full bg-navy-950 border-t border-navy-800">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-navy-900 border-b border-navy-800">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-violet-400" />
          <span className="text-xs font-semibold text-white">Code Execution Console (Judge0)</span>
          <span className={`cc-badge ${langInfo.badgeColor}`}>{langInfo.label}</span>
        </div>

        <div className="flex items-center gap-3">
          {result?.status && (
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`cc-badge ${
                  isAccepted
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {isAccepted ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {result.status.description}
              </span>
              {result.time && (
                <span className="hidden sm:inline-flex items-center gap-1 text-slate-400">
                  <Clock className="w-3 h-3" /> {result.time}s
                </span>
              )}
              {result.memory && (
                <span className="hidden sm:inline-flex items-center gap-1 text-slate-400">
                  <Cpu className="w-3 h-3" /> {Math.round(result.memory)} KB
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="cc-btn-primary py-1.5 px-3.5 text-xs"
          >
            {running ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Run Code
              </>
            )}
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-navy-800 ${compact ? 'h-48' : 'h-56'}`}>
        <div className="flex flex-col p-3">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Custom Input (stdin)
          </label>
          <textarea
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="Enter program input lines here..."
            className="flex-1 w-full resize-none bg-navy-900 border border-navy-800 rounded-lg p-2.5 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="md:col-span-2 flex flex-col p-3 overflow-hidden">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Output & Diagnostics
          </label>
          <div className="flex-1 overflow-y-auto bg-navy-900 border border-navy-800 rounded-lg p-3 font-mono text-xs space-y-2">
            {!result && !errorMsg && !running && (
              <p className="text-slate-500">
                Click <span className="text-violet-400 font-semibold">Run Code</span> to execute your{' '}
                {langInfo.label} code remotely via Judge0.
              </p>
            )}

            {running && (
              <div className="flex items-center gap-2 text-violet-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                Compiling and executing on Judge0 sandbox...
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 whitespace-pre-wrap">
                {errorMsg}
              </div>
            )}

            {hasCompileError && (
              <div>
                <p className="text-amber-400 font-semibold mb-1">Compilation Error:</p>
                <pre className="text-amber-200 whitespace-pre-wrap break-words">
                  {result.compileOutput}
                </pre>
              </div>
            )}

            {hasRuntimeError && (
              <div>
                <p className="text-rose-400 font-semibold mb-1">Runtime Error (stderr):</p>
                <pre className="text-rose-200 whitespace-pre-wrap break-words">
                  {result.stderr}
                </pre>
              </div>
            )}

            {result?.stdout && (
              <div>
                <p className="text-emerald-400 font-semibold mb-1">Standard Output (stdout):</p>
                <pre className="text-slate-100 whitespace-pre-wrap break-words">
                  {result.stdout}
                </pre>
              </div>
            )}

            {result && !result.stdout && !hasCompileError && !hasRuntimeError && (
              <p className="text-slate-400">
                Program finished with status: {result.status?.description} (no stdout output).
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodeExecutionPanel;
