import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { XIcon } from 'lucide-react';
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../utils/helpers';

export default function TaskModal({ task, projectId, projectMembers = [], onClose, onSave }) {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    assignee: task?.assignee?._id || task?.assignee || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'todo',
    dueDate: task?.dueDate ? task.dueDate.split('T')[0] : '',
    project: task?.project?._id || task?.project || projectId || ''
  });
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState(projectMembers);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!projectId) {
      api.get('/projects').then(r => setProjects(r.data.projects || []));
    }
  }, [projectId]);

  useEffect(() => {
    if (form.project && !projectId) {
      api.get(`/projects/${form.project}`).then(r => setMembers(r.data.project?.members || []));
    }
  }, [form.project, projectId]);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title required'); return; }
    if (!form.project) { toast.error('Project required'); return; }
    setLoading(true);
    try {
      const payload = { ...form, assignee: form.assignee || null };
      if (isEdit) {
        const r = await api.put(`/tasks/${task._id}`, payload);
        toast.success('Task updated');
        onSave(r.data.task);
      } else {
        const r = await api.post('/tasks', payload);
        toast.success('Task created');
        onSave(r.data.task);
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  const membersList = projectMembers.length > 0 ? projectMembers : members;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg card animate-slide-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-lg text-white">{isEdit ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors"><XIcon size={20} /></button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Title *</label>
            <input name="title" value={form.title} onChange={handle} className="input" placeholder="Task title" required />
          </div>

          <div>
            <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Description</label>
            <textarea name="description" value={form.description} onChange={handle}
              className="input resize-none" rows={3} placeholder="Optional description..." />
          </div>

          {!projectId && (
            <div>
              <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Project *</label>
              <select name="project" value={form.project} onChange={handle} className="input">
                <option value="">Select project...</option>
                {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Priority</label>
              <select name="priority" value={form.priority} onChange={handle} className="input">
                {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Status</label>
              <select name="status" value={form.status} onChange={handle} className="input">
                {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Assignee</label>
              <select name="assignee" value={form.assignee} onChange={handle} className="input">
                <option value="">Unassigned</option>
                {membersList.map(m => {
                  const u = m.user || m;
                  return <option key={u._id} value={u._id}>{u.name}</option>;
                })}
              </select>
            </div>
            <div>
              <label className="block text-sm font-display font-medium text-slate-300 mb-1.5">Due Date</label>
              <input type="date" name="dueDate" value={form.dueDate} onChange={handle} className="input" />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : (isEdit ? 'Save changes' : 'Create task')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
