import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import { PlusIcon, ArrowLeftIcon, UsersIcon, XIcon, UserPlusIcon } from 'lucide-react';
import { STATUS_CONFIG } from '../utils/helpers';

function AddMemberModal({ projectId, onClose, onAdd }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api.post(`/projects/${projectId}/members`, { email, role });
      toast.success('Member added');
      onAdd(r.data.project);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm card animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-lg text-white">Add Member</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white"><XIcon size={20} /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="member@example.com" required />
          </div>
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Role</label>
            <select value={role} onChange={e => setRole(e.target.value)} className="input">
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [view, setView] = useState('kanban'); // kanban | list

  useEffect(() => {
    Promise.all([
      api.get(`/projects/${id}`),
      api.get(`/tasks?project=${id}`)
    ]).then(([pRes, tRes]) => {
      setProject(pRes.data.project);
      setTasks(tRes.data.tasks || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks(t => t.filter(x => x._id !== taskId));
      toast.success('Task deleted');
    } catch { toast.error('Failed'); }
  };

  const handleTaskSave = (task) => {
    setTasks(prev => {
      const idx = prev.findIndex(t => t._id === task._id);
      if (idx >= 0) { const n = [...prev]; n[idx] = task; return n; }
      return [task, ...prev];
    });
  };

  const handleStatusChange = (updated) => {
    setTasks(prev => prev.map(t => t._id === updated._id ? updated : t));
  };

  const isAdmin = project && (
    project.owner?._id === user?._id ||
    project.members?.some(m => m.user?._id === user?._id && m.role === 'admin') ||
    user?.role === 'admin'
  );

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!project) return <div className="text-center py-20 text-slate-500">Project not found</div>;

  const columns = Object.entries(STATUS_CONFIG).map(([status, cfg]) => ({
    status, cfg, tasks: tasks.filter(t => t.status === status)
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <Link to="/projects" className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-300 mb-4 w-fit">
          <ArrowLeftIcon size={14} /> All projects
        </Link>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${project.color}20`, border: `1px solid ${project.color}40` }}>
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: project.color }} />
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl text-white">{project.name}</h1>
              {project.description && <p className="text-slate-400 text-sm mt-0.5">{project.description}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button onClick={() => setShowMemberModal(true)} className="btn-secondary text-xs">
                <UserPlusIcon size={14} /> Add Member
              </button>
            )}
            <button onClick={() => { setEditingTask(null); setShowTaskModal(true); }} className="btn-primary">
              <PlusIcon size={16} /> New Task
            </button>
          </div>
        </div>
      </div>

      {/* Members */}
      <div className="flex items-center gap-2 flex-wrap">
        <UsersIcon size={14} className="text-slate-500" />
        {project.members?.map(m => (
          <div key={m.user?._id} className="flex items-center gap-1.5 badge bg-slate-800/60 border border-slate-700/50 text-slate-300 py-1 px-2">
            <div className="w-4 h-4 bg-indigo-600 rounded-full flex items-center justify-center text-[8px] font-bold text-white">
              {m.user?.name?.[0]?.toUpperCase()}
            </div>
            <span>{m.user?.name}</span>
            <span className="text-slate-500">·{m.role}</span>
            {isAdmin && m.user?._id !== project.owner?._id && (
              <button onClick={async () => {
                try { await api.delete(`/projects/${id}/members/${m.user._id}`); setProject(p => ({ ...p, members: p.members.filter(x => x.user?._id !== m.user._id) })); toast.success('Removed'); }
                catch { toast.error('Failed'); }
              }} className="text-slate-600 hover:text-red-400 ml-0.5"><XIcon size={10} /></button>
            )}
          </div>
        ))}
      </div>

      {/* View toggle */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
        <div className="flex gap-1 glass rounded-lg p-1">
          {['kanban', 'list'].map(v => (
            <button key={v} onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded text-xs font-display font-medium transition-all ${view === v ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban Board */}
      {view === 'kanban' && (
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          {columns.map(({ status, cfg, tasks: colTasks }) => (
            <div key={status} className="glass rounded-xl p-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                  <span className="font-display font-semibold text-sm text-slate-300">{cfg.label}</span>
                </div>
                <span className="badge bg-slate-800 text-slate-400">{colTasks.length}</span>
              </div>
              <div className="space-y-2 min-h-[100px]">
                {colTasks.map(task => (
                  <TaskCard key={task._id} task={task}
                    onEdit={t => { setEditingTask(t); setShowTaskModal(true); }}
                    onDelete={handleDeleteTask}
                    onStatusChange={handleStatusChange}
                    compact />
                ))}
                {colTasks.length === 0 && (
                  <div className="border-2 border-dashed border-slate-800 rounded-lg h-16 flex items-center justify-center">
                    <span className="text-xs text-slate-700">No tasks</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List view */}
      {view === 'list' && (
        <div className="space-y-2">
          {tasks.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-slate-500">No tasks yet. Create one!</p>
            </div>
          ) : tasks.map(task => (
            <TaskCard key={task._id} task={task}
              onEdit={t => { setEditingTask(t); setShowTaskModal(true); }}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {showTaskModal && (
        <TaskModal
          task={editingTask}
          projectId={id}
          projectMembers={project.members || []}
          onClose={() => { setShowTaskModal(false); setEditingTask(null); }}
          onSave={handleTaskSave}
        />
      )}

      {showMemberModal && (
        <AddMemberModal
          projectId={id}
          onClose={() => setShowMemberModal(false)}
          onAdd={p => setProject(p)}
        />
      )}
    </div>
  );
}
