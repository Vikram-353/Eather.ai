import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { STATUS_CONFIG, PRIORITY_CONFIG, isOverdue, formatDate } from '../utils/helpers';
import { AlertCircleIcon, CheckCircleIcon, ClockIcon, FolderIcon, TrendingUpIcon } from 'lucide-react';

const StatCard = ({ label, value, icon: Icon, color, sub }) => (
  <div className="card">
    <div className="flex items-start justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} />
      </div>
      <span className="font-display font-bold text-3xl text-white">{value}</span>
    </div>
    <p className="font-display font-semibold text-slate-200">{label}</p>
    {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tasks/dashboard/stats')
      .then(r => setStats(r.data.stats))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const { tasksByStatus = {}, overdueCount = 0, projectCount = 0, totalTasks = 0, recentTasks = [], myTasksByStatus = {} } = stats || {};

  const donePercent = totalTasks > 0 ? Math.round((tasksByStatus.done || 0) / totalTasks * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display font-bold text-2xl text-white">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-slate-400 mt-1">Here's what's happening across your projects</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Tasks" value={totalTasks} icon={TrendingUpIcon}
          color="bg-indigo-500/20 text-indigo-400" sub={`${donePercent}% complete`} />
        <StatCard label="In Progress" value={tasksByStatus.in_progress || 0} icon={ClockIcon}
          color="bg-blue-500/20 text-blue-400" sub="Active tasks" />
        <StatCard label="Overdue" value={overdueCount} icon={AlertCircleIcon}
          color={overdueCount > 0 ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"} sub="Need attention" />
        <StatCard label="Projects" value={projectCount} icon={FolderIcon}
          color="bg-purple-500/20 text-purple-400" sub="Active projects" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* My Tasks Overview */}
        <div className="card">
          <h2 className="font-display font-semibold text-white mb-4">My Task Status</h2>
          <div className="space-y-3">
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <div key={key} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                  <span className="text-sm text-slate-300 font-display">{cfg.label}</span>
                </div>
                <span className="font-mono text-sm font-medium text-slate-200">{myTasksByStatus[key] || 0}</span>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div className="mt-4 pt-4 border-t border-slate-800/50">
            <div className="flex justify-between text-xs text-slate-500 mb-2">
              <span>Overall completion</span>
              <span>{donePercent}%</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5">
              <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-700"
                style={{ width: `${donePercent}%` }} />
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-white">Recent Tasks</h2>
            <Link to="/tasks" className="text-xs text-indigo-400 hover:text-indigo-300 font-display">View all →</Link>
          </div>
          {recentTasks.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircleIcon size={32} className="text-slate-700 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No tasks yet</p>
              <Link to="/projects" className="text-indigo-400 text-sm hover:text-indigo-300 mt-1 inline-block">Create a project →</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {recentTasks.map(task => (
                <div key={task._id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 transition-colors">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_CONFIG[task.status]?.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-display font-medium text-slate-200 truncate">{task.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {task.project?.name} {task.assignee && `• ${task.assignee.name}`}
                    </p>
                  </div>
                  {task.dueDate && (
                    <span className={`text-xs font-mono flex-shrink-0 ${isOverdue(task.dueDate, task.status) ? 'text-red-400' : 'text-slate-500'}`}>
                      {formatDate(task.dueDate)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Overdue alert */}
      {overdueCount > 0 && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-3">
          <AlertCircleIcon size={20} className="text-red-400 flex-shrink-0" />
          <div>
            <p className="font-display font-semibold text-red-300">
              {overdueCount} overdue {overdueCount === 1 ? 'task' : 'tasks'} need attention
            </p>
            <Link to="/tasks?overdue=true" className="text-red-400 hover:text-red-300 text-sm">
              View overdue tasks →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
