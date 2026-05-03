import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getInitials, formatDate } from '../utils/helpers';
import { ShieldIcon, UserIcon } from 'lucide-react';

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/users').then(r => setUsers(r.data.users || [])).catch(console.error).finally(() => setLoading(false));
  }, []);

  const changeRole = async (userId, role) => {
    try {
      const r = await api.put(`/users/${userId}/role`, { role });
      setUsers(u => u.map(x => x._id === userId ? r.data.user : x));
      toast.success('Role updated');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <ShieldIcon size={20} className="text-amber-400" />
          <h1 className="font-display font-bold text-2xl text-white">Admin Panel</h1>
        </div>
        <p className="text-slate-400">Manage users and roles</p>
      </div>

      <div className="card">
        <h2 className="font-display font-semibold text-white mb-4">All Users ({users.length})</h2>
        <div className="space-y-2">
          {users.map(u => (
            <div key={u._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
                  {getInitials(u.name)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display font-semibold text-sm text-slate-200">{u.name}</p>
                    {u._id === currentUser?._id && (
                      <span className="badge bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">You</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-xs text-slate-600 font-mono hidden sm:block">{formatDate(u.createdAt)}</p>
                <select
                  value={u.role}
                  onChange={e => changeRole(u._id, e.target.value)}
                  disabled={u._id === currentUser?._id}
                  className={`input w-auto text-xs py-1.5 ${u.role === 'admin' ? 'text-amber-300' : 'text-slate-300'}`}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
