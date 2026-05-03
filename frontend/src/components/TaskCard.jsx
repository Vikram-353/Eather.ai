import React from 'react';
import { STATUS_CONFIG, PRIORITY_CONFIG, isOverdue, formatDate, getInitials } from '../utils/helpers';
import { CalendarIcon, EditIcon, Trash2Icon } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, compact = false }) {
  const overdue = isOverdue(task.dueDate, task.status);
  const statusCfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.todo;
  const priorityCfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  const handleStatusChange = async (newStatus) => {
    try {
      const r = await api.patch(`/tasks/${task._id}/status`, { status: newStatus });
      onStatusChange && onStatusChange(r.data.task);
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className={`glass rounded-xl p-4 transition-all duration-200 hover:border-slate-700/60 group ${overdue ? 'border-red-500/20' : ''}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display font-semibold text-sm text-slate-200 line-clamp-2 flex-1">{task.title}</h3>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          {onEdit && (
            <button onClick={() => onEdit(task)} className="p-1 rounded text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors">
              <EditIcon size={13} />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(task._id)} className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
              <Trash2Icon size={13} />
            </button>
          )}
        </div>
      </div>

      {task.description && !compact && (
        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className={`badge border ${priorityCfg.color}`}>{priorityCfg.label}</span>
        <select
          value={task.status}
          onChange={e => handleStatusChange(e.target.value)}
          className={`badge border cursor-pointer bg-transparent ${statusCfg.color} focus:outline-none`}
          onClick={e => e.stopPropagation()}
        >
          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
            <option key={k} value={k} className="bg-slate-800 text-slate-200">{v.label}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {task.assignee ? (
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                {getInitials(task.assignee.name)}
              </div>
              <span className="text-slate-400">{task.assignee.name?.split(' ')[0]}</span>
            </div>
          ) : (
            <span className="text-slate-600">Unassigned</span>
          )}
        </div>
        {task.dueDate && (
          <div className={`flex items-center gap-1 ${overdue ? 'text-red-400' : 'text-slate-500'}`}>
            <CalendarIcon size={11} />
            <span className="font-mono">{formatDate(task.dueDate)}</span>
          </div>
        )}
      </div>

      {task.project?.name && (
        <div className="mt-2 pt-2 border-t border-slate-800/50">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: task.project.color || '#6366f1' }} />
            <span className="text-xs text-slate-500">{task.project.name}</span>
          </div>
        </div>
      )}
    </div>
  );
}
