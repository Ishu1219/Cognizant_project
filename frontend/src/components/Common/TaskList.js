import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import {
  getTasksByUser,
  updateTask,
  deleteTask,
  createTask,
} from "../../services/notificationServices";
import "../../assets/styles/layout.css";
import "../../assets/styles/tasks.css";

const STATUS_OPTIONS = ["PENDING", "IN_PROGRESS", "COMPLETED", "OVERDUE", "CANCELLED"];

const STATUS_COLOR = {
  PENDING:     "#f59e0b",
  IN_PROGRESS: "#3b82f6",
  COMPLETED:   "#10b981",
  OVERDUE:     "#ef4444",
  CANCELLED:   "#6b7280",
};

const TaskList = ({ canCreate = false }) => {
  const { user } = useAuth();
  const userId = user?.userId;

  const [collapsed, setCollapsed]       = useState(false);
  const [tasks, setTasks]               = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);

  const [showForm, setShowForm]     = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData]     = useState({
    description: "",
    dueDate: "",
    relatedEntityId: "",
  });

  const loadTasks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getTasksByUser(userId);
      setTasks(res.data.data || []);
    } catch {
      setError("Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await updateTask(taskId, { status: newStatus });
      setTasks(prev => prev.map(t => t.taskId === taskId ? res.data.data : t));
    } catch {
      alert("Failed to update task.");
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm("Delete this task?")) return;
    try {
      await deleteTask(taskId);
      setTasks(prev => prev.filter(t => t.taskId !== taskId));
    } catch {
      alert("Failed to delete task.");
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        assignedToUserId: userId,
        description: formData.description,
        dueDate: formData.dueDate || null,
        relatedEntityId: formData.relatedEntityId
          ? Number(formData.relatedEntityId) : null,
      };
      const res = await createTask(payload);
      setTasks(prev => [res.data.data, ...prev]);
      setShowForm(false);
      setFormData({ description: "", dueDate: "", relatedEntityId: "" });
    } catch {
      alert("Failed to create task.");
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = statusFilter === "ALL"
    ? tasks
    : tasks.filter(t => t.status === statusFilter);

  const counts = STATUS_OPTIONS.reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s).length;
    return acc;
  }, {});

  return (
    <div className="app-shell">

      {/* ── Sidebar ─────────────────────────────────────────── */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        role={user?.role}
      />

      <div className="app-main">

        {/* ── Navbar ──────────────────────────────────────────── */}
        <Navbar title="My Tasks" />

        <div className="app-content">

          {/* ── Page header ─────────────────────────────────── */}
          <div className="task-page-header">
            <div>
              <h1 className="task-page-title">✅ My Tasks</h1>
              <p className="task-page-sub">
                {tasks.length} total &nbsp;·&nbsp;
                <span style={{ color: "#f59e0b" }}>{counts.PENDING || 0} pending</span>
                &nbsp;·&nbsp;
                <span style={{ color: "#ef4444" }}>{counts.OVERDUE || 0} overdue</span>
              </p>
            </div>
            {canCreate && (
              <button
                className="task-btn-primary"
                onClick={() => setShowForm(p => !p)}
              >
                {showForm ? "Cancel" : "+ New Task"}
              </button>
            )}
          </div>

          {/* ── Create form ─────────────────────────────────── */}
          {showForm && (
            <form className="task-create-form" onSubmit={handleCreate}>
              <div className="task-form-row">
                <label>Description *</label>
                <textarea
                  required
                  maxLength={500}
                  placeholder="Describe the task..."
                  value={formData.description}
                  onChange={e =>
                    setFormData(p => ({ ...p, description: e.target.value }))
                  }
                />
              </div>
              <div className="task-form-inline">
                <div className="task-form-row">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={e =>
                      setFormData(p => ({ ...p, dueDate: e.target.value }))
                    }
                  />
                </div>
                <div className="task-form-row">
                  <label>Related Entity ID</label>
                  <input
                    type="number"
                    placeholder="Optional"
                    value={formData.relatedEntityId}
                    onChange={e =>
                      setFormData(p => ({ ...p, relatedEntityId: e.target.value }))
                    }
                  />
                </div>
              </div>
              <button
                type="submit"
                className="task-btn-primary"
                disabled={submitting}
              >
                {submitting ? "Saving…" : "Create Task"}
              </button>
            </form>
          )}

          {/* ── Filter bar ──────────────────────────────────── */}
          <div className="task-filter-bar">
            <button
              className={`task-filter-btn ${statusFilter === "ALL" ? "active" : ""}`}
              onClick={() => setStatusFilter("ALL")}
            >
              All ({tasks.length})
            </button>
            {STATUS_OPTIONS.map(s => (
              <button
                key={s}
                className={`task-filter-btn ${statusFilter === s ? "active" : ""}`}
                style={
                  statusFilter === s
                    ? { backgroundColor: STATUS_COLOR[s], borderColor: STATUS_COLOR[s], color: "#fff" }
                    : {}
                }
                onClick={() => setStatusFilter(s)}
              >
                {s.replace("_", " ")} ({counts[s] || 0})
              </button>
            ))}
          </div>

          {/* ── Content ─────────────────────────────────────── */}
          {loading && <p className="task-status-msg">Loading tasks…</p>}
          {error   && <p className="task-status-msg task-error">{error}</p>}

          {!loading && !error && filtered.length === 0 && (
            <div className="task-empty">
              <span>🎉</span>
              <p>
                No{" "}
                {statusFilter !== "ALL"
                  ? statusFilter.replace("_", " ").toLowerCase() + " "
                  : ""}
                tasks found.
              </p>
            </div>
          )}

          <div className="task-grid">
            {filtered.map(t => (
              <div
                key={t.taskId}
                className="task-card"
                style={{ borderTop: `3px solid ${STATUS_COLOR[t.status] || "#6b7280"}` }}
              >
                <p className="task-card-desc">{t.description}</p>

                <div className="task-card-meta">
                  {t.dueDate && (
                    <span
                      className={`task-due ${
                        t.status === "OVERDUE" ? "task-due-overdue" : ""
                      }`}
                    >
                      📅 Due: {t.dueDate}
                    </span>
                  )}
                  {t.relatedEntityId && (
                    <span className="task-entity">
                      🔗 Entity #{t.relatedEntityId}
                    </span>
                  )}
                </div>

                <div className="task-card-footer">
                  <span
                    className="task-status-badge"
                    style={{ backgroundColor: STATUS_COLOR[t.status] || "#6b7280" }}
                  >
                    {t.status.replace("_", " ")}
                  </span>

                  <div className="task-card-actions">
                    <select
                      value={t.status}
                      onChange={e => handleStatusChange(t.taskId, e.target.value)}
                      className="task-status-select"
                    >
                      {STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                    {canCreate && (
                      <button
                        className="task-btn-danger-sm"
                        onClick={() => handleDelete(t.taskId)}
                        title="Delete task"
                      >
                        🗑
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>{/* end app-content */}
      </div>{/* end app-main */}
    </div>  /* end app-shell */
  );
};

export default TaskList;