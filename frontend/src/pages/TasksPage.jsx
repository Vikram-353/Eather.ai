import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../utils/api";
import toast from "react-hot-toast";
import TaskCard from "../components/TaskCard";
import TaskModal from "../components/TaskModal";
import { PlusIcon, FilterIcon, SearchIcon } from "lucide-react";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "../utils/helpers";

export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    status: "",
    priority: "",
    myTasks: searchParams.get("myTasks") || "",
    overdue: searchParams.get("overdue") || "",
  });

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.priority) params.append("priority", filters.priority);
      if (filters.myTasks) params.append("myTasks", "true");
      if (filters.overdue) params.append("overdue", "true");
      const r = await api.get(`/tasks?${params}`);
      setTasks(r.data.tasks || []);
    } catch (e) {
      toast.error("Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [filters]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete task?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((t) => t.filter((x) => x._id !== id));
      toast.success("Deleted");
    } catch {
      toast.error("Failed");
    }
  };

  const handleSave = (task) => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t._id === task._id);
      if (idx >= 0) {
        const n = [...prev];
        n[idx] = task;
        return n;
      }
      return [task, ...prev];
    });
  };

  const handleStatusChange = (updated) => {
    setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
  };

  const filtered = tasks.filter(
    (t) =>
      !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Tasks</h1>
          <p className="text-slate-400 mt-1">
            {filtered.length} task{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={() => {
            setEditingTask(null);
            setShowModal(true);
          }}
          className="btn-primary"
        >
          <PlusIcon size={16} /> New Task
        </button>
      </div>

      {/* Filters */}
      <div className="card space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <FilterIcon size={14} className="text-slate-500" />
          <span className="text-sm font-display font-medium text-slate-400">
            Filters
          </span>
        </div>

        <div className="relative">
          <SearchIcon
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
            placeholder="Search tasks..."
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({ ...f, status: e.target.value }))
            }
            className="input w-auto text-sm"
          >
            <option value="">All statuses</option>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) =>
              setFilters((f) => ({ ...f, priority: e.target.value }))
            }
            className="input w-auto text-sm"
          >
            <option value="">All priorities</option>
            {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            onClick={() =>
              setFilters((f) => ({ ...f, myTasks: f.myTasks ? "" : "true" }))
            }
            className={`badge border py-1.5 px-3 cursor-pointer transition-all ${filters.myTasks ? "bg-indigo-600/30 text-indigo-300 border-indigo-500/50" : "bg-slate-800/50 text-slate-400 border-slate-700/50 hover:text-slate-200"}`}
          >
            My tasks
          </button>

          <button
            onClick={() =>
              setFilters((f) => ({ ...f, overdue: f.overdue ? "" : "true" }))
            }
            className={`badge border py-1.5 px-3 cursor-pointer transition-all ${filters.overdue ? "bg-red-600/30 text-red-300 border-red-500/50" : "bg-slate-800/50 text-slate-400 border-slate-700/50 hover:text-slate-200"}`}
          >
            Overdue
          </button>

          {(filters.status ||
            filters.priority ||
            filters.myTasks ||
            filters.overdue) && (
            <button
              onClick={() =>
                setFilters({
                  status: "",
                  priority: "",
                  myTasks: "",
                  overdue: "",
                })
              }
              className="text-xs text-slate-500 hover:text-slate-300 px-2"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Tasks */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-slate-500 mb-2">No tasks found</p>
          <button
            onClick={() => {
              setEditingTask(null);
              setShowModal(true);
            }}
            className="btn-primary mx-auto"
          >
            <PlusIcon size={14} /> Create task
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={(t) => {
                setEditingTask(t);
                setShowModal(true);
              }}
              onDelete={handleDelete}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}

      {showModal && (
        <TaskModal
          task={editingTask}
          onClose={() => {
            setShowModal(false);
            setEditingTask(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
