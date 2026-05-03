import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { PlusIcon, FolderIcon, UsersIcon, CheckCircleIcon, XIcon } from 'lucide-react';
import { PROJECT_COLORS, formatDate } from '../utils/helpers';

function ProjectModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: '', description: '', dueDate: '', color: PROJECT_COLORS[0] });
  const [loading, setLoading] = useState(false);
  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api.post('/projects', form);
      toast.success('Project created!');
      onSave(r.data.project);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md card animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-lg text-white">New Project</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white"><XIcon size={20} /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Name *</label>
            <input name="name" value={form.name} onChange={handle} className="input" placeholder="Project name" required />
          </div>
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={handle} className="input resize-none" rows={2} />
          </div>
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Due Date</label>
            <input type="date" name="dueDate" value={form.dueDate} onChange={handle} className="input" />
          </div>
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-2">Color</label>
            <div className="flex gap-2">
              {PROJECT_COLORS.map(c => (
                <button type="button" key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                  className={`w-7 h-7 rounded-full transition-all ${form.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    api.get('/projects')
      .then(r => setProjects(r.data.projects || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const deleteProject = async (id) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects(p => p.filter(x => x._id !== id));
      toast.success('Project deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Projects</h1>
          <p className="text-slate-400 mt-1">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <PlusIcon size={16} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="card text-center py-16">
          <FolderIcon size={48} className="text-slate-700 mx-auto mb-4" />
          <h3 className="font-display font-semibold text-slate-300 mb-2">No projects yet</h3>
          <p className="text-slate-500 mb-4">Create your first project to start managing tasks</p>
          <button onClick={() => setShowModal(true)} className="btn-primary mx-auto"><PlusIcon size={16} /> New Project</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(project => {
            const total = Object.values(project.taskCounts || {}).reduce((a, b) => a + b, 0);
            const done = project.taskCounts?.done || 0;
            const pct = total > 0 ? Math.round(done / total * 100) : 0;
            return (
              <div key={project._id} className="card glass-hover group relative">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${project.color}20`, border: `1px solid ${project.color}40` }}>
                    <FolderIcon size={18} style={{ color: project.color }} />
                  </div>
                  <span className={`badge border ${project.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-500/20 text-slate-400 border-slate-500/30'}`}>
                    {project.status}
                  </span>
                </div>

                <Link to={`/projects/${project._id}`}>
                  <h3 className="font-display font-bold text-white mb-1 hover:text-indigo-300 transition-colors">{project.name}</h3>
                </Link>
                {project.description && <p className="text-xs text-slate-500 mb-3 line-clamp-2">{project.description}</p>}

                {/* Progress */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                    <span>{done}/{total} tasks done</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1">
                    <div className="h-1 rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: project.color }} />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <UsersIcon size={12} />
                    <span>{project.members?.length || 0} members</span>
                  </div>
                  {project.dueDate && <span className="font-mono">{formatDate(project.dueDate)}</span>}
                </div>

                <div className="flex gap-2 mt-3 pt-3 border-t border-slate-800/50 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link to={`/projects/${project._id}`} className="btn-secondary flex-1 justify-center text-xs py-1.5">Open</Link>
                  <button onClick={() => deleteProject(project._id)} className="btn-danger py-1.5 text-xs px-3">Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && <ProjectModal onClose={() => setShowModal(false)} onSave={p => setProjects(prev => [p, ...prev])} />}
    </div>
  );
}
