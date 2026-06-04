import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  getAllAssignments, createAssignment,
  updateAssignment, deleteAssignment,
  getAllDrivers, getAllVehicles,
  getAllRoutes, getAllDispatchers,
  getAllRouteSchedules,
} from "../../services/adminServices";
import {
  getAllDrivers          as getDriverSelf,
  getAssignmentsByDriverId,
} from "../../services/driverServices";

import Sidebar from "./Sidebar";
import Navbar  from "./Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/driverAssignments.css";

// ── Badge ─────────────────────────────────────────────
const Badge = ({ status }) => {
  if (!status) return <span className="badge badge-assign-assigned">—</span>;
  const classMap = {
    ASSIGNED:  "badge badge-assign-assigned",
    ACTIVE:    "badge badge-assign-active",
    COMPLETED: "badge badge-assign-completed",
    CANCELLED: "badge badge-assign-cancelled",
  };
  return (
    <span className={classMap[status] || "badge badge-assign-assigned"}>
      {status}
    </span>
  );
};

const SelectField = ({ label, name, value, onChange, options, required, disabled }) => (
  <div className="form-field">
    <label>{label}{required && <span className="req"> *</span>}</label>
    <select name={name} value={value} onChange={onChange} disabled={disabled}>
      <option value="">Select</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const EMPTY_FORM = {
  scheduleId: "", driverId: "", vehicleId: "",
  routeId: "", dispatcherId: "", status: "",
};

const STATUS_OPTIONS = [
  { value: "ASSIGNED",  label: "Assigned" },
  { value: "ACTIVE",    label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_FILTERS = ["ALL", "ASSIGNED", "ACTIVE", "COMPLETED", "CANCELLED"];

// ── Modal ─────────────────────────────────────────────
const Modal = ({ mode, assignment, onClose, onSave, saving, error,
  drivers, vehicles, routes, dispatchers, routeSchedules,
  isDispatcherRole, myDispatcherId }) => {

  const [form, setForm] = useState(EMPTY_FORM);

  // ── Format schedule label ─────────────────────────
 const formatScheduleLabel = (s) => {
  const route = routes.find(r => String(r.routeId) === String(s.routeId));
  const routeName = route?.routeName || s.routeName || `Route #${s.routeId}`;
  const date      = s.scheduleDate || "—";
  const time      = s.startTime && s.endTime
    ? `${s.startTime} – ${s.endTime}` : "—";
  const vehicle   = s.vehicleRegNumber || `#${s.vehicleId}`;
  return `${routeName}  |  ${date}  |  ${time}  |  ${vehicle}`;
};

  useEffect(() => {
    if (mode === "edit" && assignment) {
      setForm({
        scheduleId:   "",
        driverId:     assignment.driverId     || "",
        vehicleId:    assignment.vehicleId    || "",
        routeId:      assignment.routeId      || "",
        dispatcherId: assignment.dispatcherId || "",
        status:       assignment.status       || "",
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        dispatcherId: isDispatcherRole && myDispatcherId ? myDispatcherId : "",
      });
    }
  }, [mode, assignment, isDispatcherRole, myDispatcherId]);

  const handleChange = e => {
    const { name, value } = e.target;

    if (name === "scheduleId") {
      // Auto-fill route and vehicle from selected schedule
      const selected = routeSchedules.find(s => String(s.scheduleId) === String(value));
      setForm(prev => ({
        ...prev,
        scheduleId: value,
        routeId:    selected ? String(selected.routeId)   : "",
        vehicleId:  selected ? String(selected.vehicleId) : "",
      }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
  };

  // Show driver dropdown only after schedule is selected
  const showDriver = !!form.scheduleId || mode === "edit";

  // Find vehicle details for display
  const selectedVehicle = vehicles.find(
    v => String(v.vehicleId) === String(form.vehicleId)
  );

  const handleSubmit = () => {
    if (mode === "create") {
      onSave({
        driverId:     form.driverId     ? Number(form.driverId)     : null,
        vehicleId:    form.vehicleId    ? Number(form.vehicleId)    : null,
        routeId:      form.routeId      ? Number(form.routeId)      : null,
        dispatcherId: isDispatcherRole
          ? (myDispatcherId ? Number(myDispatcherId) : null)
          : (form.dispatcherId ? Number(form.dispatcherId) : null),
      });
    } else {
      onSave({
        driverId:     form.driverId     ? Number(form.driverId)     : null,
        vehicleId:    form.vehicleId    ? Number(form.vehicleId)    : null,
        routeId:      form.routeId      ? Number(form.routeId)      : null,
        dispatcherId: isDispatcherRole
          ? (myDispatcherId ? Number(myDispatcherId) : null)
          : (form.dispatcherId ? Number(form.dispatcherId) : null),
        status:       form.status       || null,
      });
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="modal-title">
              {mode === "create" ? "Add New Assignment" : "Edit Assignment"}
            </div>
            <div className="modal-subtitle">
              {mode === "create"
                ? "Select a schedule, then assign a driver"
                : "Update assignment information"}
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {error && <div className="modal-error">{error}</div>}
          <div className="form-grid">

            {/* Step 1 — Schedule (create mode) */}
            {mode === "create" && (
              <SelectField
                label="Schedule (Route | Date | Time)"
                name="scheduleId"
                value={form.scheduleId}
                onChange={handleChange}
                required
                options={routeSchedules.map(s => ({
                  value: s.scheduleId,
                  label: formatScheduleLabel(s),
                }))}
              />
            )}

            {/* Auto-filled vehicle info */}
            {showDriver && selectedVehicle && mode === "create" && (
              <div className="form-field">
                <label>Vehicle (auto-filled from schedule)</label>
                <input
                  readOnly
                  value={`${selectedVehicle.regNumber} — ${selectedVehicle.model}`}
                  style={{ background: "#f5f5f5", cursor: "not-allowed" }}
                />
              </div>
            )}

            {/* Step 2 — Driver */}
            {showDriver && (
              <SelectField
                label="Driver"
                name="driverId"
                value={form.driverId}
                onChange={handleChange}
                required
                options={drivers.map(d => ({
                  value: d.driverId,
                  label: `${d.name} — ${d.licence || d.email}`,
                }))}
              />
            )}

            {/* Dispatcher — hidden for dispatcher role */}
            {!isDispatcherRole && (
              <SelectField
                label="Dispatcher"
                name="dispatcherId"
                value={form.dispatcherId}
                onChange={handleChange}
                required
                options={dispatchers.map(d => ({
                  value: d.dispatcherId,
                  label: d.name,
                }))}
              />
            )}

            {/* Status — edit mode only */}
            {mode === "edit" && (
              <SelectField
                label="Status"
                name="status"
                value={form.status}
                onChange={handleChange}
                options={STATUS_OPTIONS}
              />
            )}

          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : mode === "create" ? "Create Assignment" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Delete Modal ──────────────────────────────────────
const DeleteModal = ({ assignment, onClose, onConfirm, deleting }) => (
  <div className="modal-overlay">
    <div className="modal modal-sm">
      <div className="modal-body">
        <div className="delete-icon">🗑️</div>
        <div className="delete-title">Delete Assignment</div>
        <div className="delete-message">
          Are you sure you want to delete assignment{" "}
          <strong>#{assignment?.assignId}</strong>?
          This action cannot be undone.
        </div>
        <div className="modal-footer modal-footer-center">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm} disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  </div>
);

// ── Main Page ─────────────────────────────────────────
const DriverAssignments = () => {
  const { user } = useAuth();
  const isDriver        = user?.role === "DRIVER";
  const isDispatcher    = user?.role === "DISPATCHER";
  const activePath      = isDriver     ? "/driver/assignments"     :
                          isDispatcher ? "/dispatcher/assignments" :
                                         "/admin/driver-assignments";

  const [collapsed,      setCollapsed]      = useState(false);
  const [assignments,    setAssignments]    = useState([]);
  const [drivers,        setDrivers]        = useState([]);
  const [vehicles,       setVehicles]       = useState([]);
  const [routes,         setRoutes]         = useState([]);
  const [dispatchers,    setDispatchers]    = useState([]);
  const [routeSchedules, setRouteSchedules] = useState([]);
  const [myDispatcherId, setMyDispatcherId] = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [search,         setSearch]         = useState("");
  const [filter,         setFilter]         = useState("ALL");
  const [modal,          setModal]          = useState(null);
  const [selected,       setSelected]       = useState(null);
  const [saving,         setSaving]         = useState(false);
  const [deleting,       setDeleting]       = useState(false);
  const [showDel,        setShowDel]        = useState(false);
  const [modalErr,       setModalErr]       = useState("");
  const [toast,          setToast]          = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      if (isDriver) {
        try {
          const driversRes = await getDriverSelf();
          const allDrivers = driversRes.data?.data || driversRes.data || [];
          const me = allDrivers.find(
            d => d.email?.toLowerCase() === user?.email?.toLowerCase()
          );
          const driverId = me?.driverId;
          if (driverId) {
            const assignRes = await getAssignmentsByDriverId(driverId);
            setAssignments(assignRes.data?.data || []);
          } else {
            setAssignments([]);
          }
        } catch {
          setAssignments([]);
        }
      } else {
        const [assignRes, driverRes, vehRes, routeRes, dispRes, schedRes] =
          await Promise.allSettled([
            getAllAssignments(),
            getAllDrivers(),
            getAllVehicles(),
            getAllRoutes(),
            getAllDispatchers(),
            getAllRouteSchedules(),
          ]);

        setAssignments(   assignRes.status === "fulfilled" ? assignRes.value.data?.data  || assignRes.value.data  || [] : []);
        setDrivers(       driverRes.status === "fulfilled" ? driverRes.value.data?.data  || driverRes.value.data  || [] : []);
        setVehicles(      vehRes.status    === "fulfilled" ? vehRes.value.data?.data     || vehRes.value.data     || [] : []);
        setRoutes(        routeRes.status  === "fulfilled" ? routeRes.value.data          || [] : []);
        setRouteSchedules(schedRes.status  === "fulfilled" ? schedRes.value.data?.data   || [] : []);

        const allDispatchers = dispRes.status === "fulfilled"
          ? dispRes.value.data?.data || dispRes.value.data || []
          : [];
        setDispatchers(allDispatchers);

        if (isDispatcher) {
          const me = allDispatchers.find(
            d => d.email?.toLowerCase() === user?.email?.toLowerCase()
              || d.name?.toLowerCase()  === user?.name?.toLowerCase()
          );
          if (me) setMyDispatcherId(me.dispatcherId);
        }
      }
    } catch {
      showToast("Failed to load assignments", "error");
    } finally { setLoading(false); }
  }, [isDriver, isDispatcher, user?.email, user?.name]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = assignments.filter(a => {
    const q = search.toLowerCase();
    const matchSearch =
      a.driverName?.toLowerCase().includes(q) ||
      a.vehicleRegNumber?.toLowerCase().includes(q) ||
      a.routeName?.toLowerCase().includes(q) ||
      a.dispatcherName?.toLowerCase().includes(q);
    return matchSearch && (filter === "ALL" || a.status === filter);
  });

  const handleCreate = async (form) => {
    setSaving(true); setModalErr("");
    try {
      await createAssignment(form);
      showToast("Assignment created successfully");
      setModal(null); fetchAll();
    } catch (e) {
      setModalErr(e.response?.data?.message || "Failed to create assignment");
    } finally { setSaving(false); }
  };

  const handleUpdate = async (form) => {
    setSaving(true); setModalErr("");
    try {
      await updateAssignment(selected.assignId, form);
      showToast("Assignment updated successfully");
      setModal(null); fetchAll();
    } catch (e) {
      setModalErr(e.response?.data?.message || "Failed to update assignment");
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteAssignment(selected.assignId);
      showToast("Assignment deleted successfully");
      setShowDel(false); fetchAll();
    } catch (e) {
      showToast(e.response?.data?.message || "Failed to delete assignment", "error");
      setShowDel(false);
    } finally { setDeleting(false); }
  };

  return (
    <div className="app-shell">
      <Sidebar active={activePath} collapsed={collapsed}
        setCollapsed={setCollapsed} role={user?.role} />

      <div className="app-main">
        <Navbar title={isDriver ? "My Assignments" : "Driver Assignments"} />

        <div className="app-content">

          {toast && (
            <div className={`toast toast-${toast.type}`}>
              {toast.type === "success" ? "✅" : "❌"} {toast.msg}
            </div>
          )}

          <div className="page-header">
            <div>
              <div className="page-title">
                {isDriver ? "My Assignments" : "Driver Assignments"}
              </div>
              <div className="page-subtitle">
                {assignments.length} total ·{" "}
                {assignments.filter(a => a.status === "ASSIGNED").length} assigned
              </div>
            </div>
            {!isDriver && (
              <button className="btn-add"
                onClick={() => { setSelected(null); setModalErr(""); setModal("create"); }}>
                + Add Assignment
              </button>
            )}
          </div>

          <div className="search-bar">
            <input className="search-input" value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by driver, vehicle, route or dispatcher..." />
            <div className="filter-pills">
              {STATUS_FILTERS.map(f => (
                <button key={f}
                  className={`filter-pill${filter === f ? " active" : ""}`}
                  onClick={() => setFilter(f)}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="table-card">
            {loading ? (
              <div className="loading-state">Loading assignments...</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📌</div>
                <div className="empty-title">No assignments found</div>
                <div className="empty-sub">
                  {search ? "Try a different search term"
                    : isDriver ? "You have no assignments yet."
                    : "Click '+ Add Assignment' to get started"}
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {["Assignment", "Driver", "Vehicle", "Route", "Dispatcher", "Status",
                        ...(!isDriver ? ["Actions"] : [])].map(h => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => (
                      <tr key={a.assignId}>
                        <td>
                          <div className="cell-avatar">
                            <div className="assignment-icon">📌</div>
                            <div className="cell-primary">#{a.assignId}</div>
                          </div>
                        </td>
                        <td>{a.driverName       || `#${a.driverId}`      || "—"}</td>
                        <td>{a.vehicleRegNumber  || `#${a.vehicleId}`    || "—"}</td>
                        <td>{a.routeName         || `#${a.routeId}`      || "—"}</td>
                        <td>{a.dispatcherName    || `#${a.dispatcherId}` || "—"}</td>
                        <td><Badge status={a.status} /></td>
                        {!isDriver && (
                          <td>
                            <div className="action-btns">
                              <button className="btn-edit"
                                onClick={() => { setSelected(a); setModalErr(""); setModal("edit"); }}>
                                Edit
                              </button>
                              <button className="btn-delete"
                                onClick={() => { setSelected(a); setShowDel(true); }}>
                                Delete
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && filtered.length > 0 && (
            <div className="result-count">
              Showing {filtered.length} of {assignments.length} assignments
            </div>
          )}

        </div>
      </div>

      {!isDriver && (modal === "create" || modal === "edit") && (
        <Modal mode={modal} assignment={selected}
          onClose={() => setModal(null)}
          onSave={modal === "create" ? handleCreate : handleUpdate}
          saving={saving} error={modalErr}
          drivers={drivers} vehicles={vehicles}
          routes={routes} dispatchers={dispatchers}
          routeSchedules={routeSchedules}
          isDispatcherRole={isDispatcher}
          myDispatcherId={myDispatcherId} />
      )}

      {!isDriver && showDel && (
        <DeleteModal assignment={selected}
          onClose={() => setShowDel(false)}
          onConfirm={handleDelete}
          deleting={deleting} />
      )}
    </div>
  );
};

export default DriverAssignments;