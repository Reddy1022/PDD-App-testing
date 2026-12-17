import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  Save,
  Copy,
  Download,
  Wand2,
  Users,
  Loader2,
  Check,
  Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import CodeExecutionPanel from '../components/CodeExecutionPanel';
import api from '../services/api';
import { LANGUAGES, LANGUAGE_LIST } from '../services/languages';
import { useEditorPreferences } from '../hooks/useEditorPreferences';

const ProjectEditorPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { prefs } = useEditorPreferences();
  const editorRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showRunner, setShowRunner] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    const loadProject = async () => {
      try {
        const { data } = await api.get(`/projects/${id}`);
        const p = data.project;
        setName(p.name);
        setDescription(p.description || '');
        setLanguage(p.language);
        setCode(p.code || '');
        setUpdatedAt(p.updatedAt);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load project.');
        navigate('/projects');
      } finally {
        setLoading(false);
      }
    };
    loadProject();
  }, [id, navigate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/projects/${id}`, {
        name,
        description,
        language,
        code,
      });
      setUpdatedAt(data.project.updatedAt);
      toast.success('Project saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleFormat = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Code copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const ext = LANGUAGES[language]?.extension || 'txt';
    const safeName = (name || 'project').toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCollaborateInRoom = async () => {
    try {
      await handleSave();
      const { data } = await api.post('/rooms', {
        name: `${name} (Live)`,
        description: description || `Collaborative session for project ${name}`,
        language,
        visibility: 'public',
        projectId: id,
        code,
      });
      toast.success(`Created room ${data.room.roomId}`);
      navigate(`/rooms/${data.room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not launch room.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout fullHeight>
        <LoadingSpinner fullScreen={false} label="Loading project workspace..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout fullHeight>
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Toolbar */}
        <div className="px-4 py-3 bg-navy-900 border-b border-navy-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/projects"
              className="p-2 rounded-xl bg-navy-800 border border-navy-700 text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-transparent text-base font-bold text-white focus:outline-none focus:border-b focus:border-violet-500 truncate max-w-xs sm:max-w-sm"
              />
              <p className="text-[11px] text-slate-400">
                Last modified: {updatedAt ? new Date(updatedAt).toLocaleString() : '—'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-navy-950 border border-navy-700 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-200 focus:outline-none focus:border-violet-500"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>

            <button type="button" onClick={handleFormat} className="cc-btn-secondary py-1.5 px-3 text-xs">
              <Wand2 className="w-3.5 h-3.5" />
              Format
            </button>
            <button type="button" onClick={handleCopy} className="cc-btn-secondary py-1.5 px-3 text-xs">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              Copy
            </button>
            <button type="button" onClick={handleDownload} className="cc-btn-secondary py-1.5 px-3 text-xs">
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={() => setShowRunner((prev) => !prev)}
              className="cc-btn-secondary py-1.5 px-3 text-xs"
            >
              <Terminal className="w-3.5 h-3.5 text-violet-400" />
              {showRunner ? 'Hide Console' : 'Show Console'}
            </button>
            <button
              type="button"
              onClick={handleCollaborateInRoom}
              className="cc-btn-secondary py-1.5 px-3 text-xs border-violet-500/40 text-violet-200"
            >
              <Users className="w-3.5 h-3.5 text-violet-400" />
              Open in Room
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="cc-btn-primary py-1.5 px-3.5 text-xs"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>
          </div>
        </div>

        {/* Description strip */}
        <div className="px-4 py-2 bg-navy-950/70 border-b border-navy-800/80 flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Description:</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a short description for this project..."
            className="flex-1 bg-transparent text-xs text-slate-300 placeholder-slate-600 focus:outline-none"
          />
        </div>

        {/* Editor */}
        <div
          className="flex-1 min-h-[260px]"
          onClick={() => editorRef.current?.focus()}
        >
          <Editor
            height="100%"
            theme="vs-dark"
            language={LANGUAGES[language]?.monacoLanguage || 'javascript'}
            value={code}
            onChange={(val) => setCode(val ?? '')}
            onMount={(editor) => {
              editorRef.current = editor;
              editor.focus();
            }}
            options={{
              fontSize: prefs.fontSize,
              tabSize: prefs.tabSize,
              minimap: { enabled: prefs.minimap },
              wordWrap: prefs.wordWrap,
              fontFamily: "'JetBrains Mono', monospace",
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 14 },
              editContext: false,
            }}
          />
        </div>

        {/* Runner */}
        {showRunner && <CodeExecutionPanel code={code} language={language} compact />}
      </div>
    </DashboardLayout>
  );
};

export default ProjectEditorPage;
