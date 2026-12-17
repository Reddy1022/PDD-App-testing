import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  Plus,
  Search,
  Trash2,
  Code2,
  Clock,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LANGUAGES, LANGUAGE_LIST } from '../services/languages';

const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', language: 'javascript' });
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const navigate = useNavigate();
  const { socket } = useSocket();

  const fetchProjects = useCallback(async () => {
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (languageFilter) params.language = languageFilter;
      const { data } = await api.get('/projects', { params });
      setProjects(data.projects || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, [search, languageFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchProjects]);

  useEffect(() => {
    if (!socket) return undefined;
    const onCreated = ({ project }) => {
      if (!project) return;
      setProjects((prev) => (prev.some((p) => p._id === project._id) ? prev : [project, ...prev]));
    };
    const onUpdated = ({ project }) => {
      if (!project) return;
      setProjects((prev) => prev.map((p) => (p._id === project._id ? { ...p, ...project } : p)));
    };
    const onDeleted = ({ projectId }) => {
      if (!projectId) return;
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
    };

    socket.on('project:created', onCreated);
    socket.on('project:updated', onUpdated);
    socket.on('project:deleted', onDeleted);
    return () => {
      socket.off('project:created', onCreated);
      socket.off('project:updated', onUpdated);
      socket.off('project:deleted', onDeleted);
    };
  }, [socket]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post('/projects', form);
      toast.success('Project created');
      setShowCreate(false);
      setForm({ name: '', description: '', language: 'javascript' });
      navigate(`/projects/${data.project._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete project "${name}"? This action cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p._id !== id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <FolderGit2 className="w-6 h-6 text-violet-400" />
              My Projects
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Create, edit, execute, and manage your saved programming projects
            </p>
          </div>
          <button type="button" onClick={() => setShowCreate(true)} className="cc-btn-primary">
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>

        {/* Search and Filters */}
        <div className="cc-card p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search projects by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="cc-input pl-10"
            />
          </div>
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="cc-input sm:w-52"
          >
            <option value="">All Languages</option>
            {LANGUAGE_LIST.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading projects..." />
        ) : projects.length === 0 ? (
          <div className="cc-card p-12 text-center space-y-3">
            <Code2 className="w-10 h-10 text-violet-400 mx-auto opacity-80" />
            <h3 className="text-lg font-semibold text-white">No projects found</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Start by creating a project to store and execute your code snippets or launch them in
              collaborative rooms.
            </p>
            <button type="button" onClick={() => setShowCreate(true)} className="cc-btn-primary mt-2">
              <Plus className="w-4 h-4" />
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => {
              const lang = LANGUAGES[project.language] || LANGUAGES.javascript;
              return (
                <div key={project._id} className="cc-card-hover p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/projects/${project._id}`}
                        className="text-base font-semibold text-white hover:text-violet-300 transition-colors line-clamp-1"
                      >
                        {project.name}
                      </Link>
                      <span className={`cc-badge shrink-0 ${lang.badgeColor}`}>{lang.label}</span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                      {project.description || 'No description provided.'}
                    </p>

                    <div className="p-2.5 rounded-xl bg-navy-950 border border-navy-800 font-mono text-[11px] text-slate-400 line-clamp-3">
                      {project.code || '// Empty file'}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-navy-800 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" />
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(project._id, project.name)}
                        disabled={deletingId === project._id}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete project"
                      >
                        {deletingId === project._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                      <Link to={`/projects/${project._id}`} className="cc-btn-secondary py-1.5 px-3 text-xs">
                        Open
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create New Project"
        subtitle="Select a language and save your project to MongoDB"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Project Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Merge Sort Implementation"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="cc-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Language</label>
            <select
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
              className="cc-input"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              rows={3}
              placeholder="Short summary of what this project does"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="cc-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="cc-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="cc-btn-primary">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default ProjectsPage;
