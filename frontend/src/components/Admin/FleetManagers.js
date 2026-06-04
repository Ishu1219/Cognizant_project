import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  getAllFleetManagers, createFleetManager, updateFleetManager, deleteFleetManager,
} from "../../services/adminServices";
import {
  validateName, validateEmail, validatePassword, validatePhone,
  validateBloodGroup, validateAddress, collectErrors, hasErrors, parseBackendError,
} from "../../utils/validators";
import Sidebar from "../Common/Sidebar";
import Navbar  from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/fleetManagers.css";

// ── Badge ─────────────────────────────────────────────
const Badge = ({ status }) => {
  const classMap = {
    ACTIVE:     "badge badge-active",
    INACTIVE:   "badge badge-inactive",
    SUSPENDED:  "badge badge-suspended",
    TERMINATED: "badge badge-terminated",
  };
  return <span className={classMap[status] || "badge badge-inactive"}>{status}</span>;
};

// ── Field with inline error ────────────────────────────
const Field = ({ label, name, value, onChange, type = "text", required, placeholder, error }) => (
  <div className="form-field">
    <label>{label}{required && <span className="req"> *</span>}</label>
    <input type={type} name={name} value={value} onChange={onChange}
      autoComplete="off" placeholder={placeholder || ""}
      className={error ? "input-error" : ""} />
    {error && <div className="field-error">⚠ {error}</div>}
  </div>
);

// ── Select with inline error ───────────────────────────
const SelectField = ({ label, name, value, onChange, options, required, error }) => (
  <div className="form-field">
    <label>{label}{required && <span className="req"> *</span>}</label>
    <select name={name} value={value} onChange={onChange}
      className={error ? "input-error" : ""}>
      <option value="">Select</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    {error && <div className="field-error">⚠ {error}</div>}
  </div>
);

// ── Constants ─────────────────────────────────────────
const EMPTY_FORM = {
  name: "", email: "", password: "", phone: "",
  emergencyContact: "", address: "", bloodGroup: "", sex: "", status: "",
};

const SEX_OPTIONS = [
  { value: "MALE",   label: "Male"   },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER",  label: "Other"  },
];

const STATUS_OPTIONS = [
  { value: "ACTIVE",     label: "Active"     },
  { value: "INACTIVE",   label: "Inactive"   },
  { value: "SUSPENDED",  label: "Suspended"  },
  { value: "TERMINATED", label: "Terminated" },
];

const STATUS_FILTERS = ["ALL", "ACTIVE", "INACTIVE", "SUSPENDED", "TERMINATED"];

// ── Validation rules ───────────────────────────────────
const validateCreate = (f) => collectErrors({
  name:             validateName(f.name, 2, 100),
  email:            f.email            ? validateEmail(f.email)            : "Email is required",
  phone:            f.phone            ? validatePhone(f.phone)            : "Phone is required",
  password:         validatePassword(f.password, true),
  emergencyContact: f.emergencyContact ? validatePhone(f.emergencyContact) : null,
  bloodGroup:       validateBloodGroup(f.bloodGroup),
  address:          validateAddress(f.address, 0, 300),
  sex:              !f.sex             ? "Sex is required"                 : null,
});

const validateUpdate = (f) => collectErrors({
  name:             f.name             ? validateName(f.name, 2, 100)          : null,
  email:            f.email            ? validateEmail(f.email)                : null,
  phone:            f.phone            ? validatePhone(f.phone)                : null,
  password:         f.password         ? validatePassword(f.password, false)   : null,
  emergencyContact: f.emergencyContact ? validatePhone(f.emergencyContact)     : null,
  bloodGroup:       f.bloodGroup       ? validateBloodGroup(f.bloodGroup)      : null,
  address:          f.address          ? validateAddress(f.address, 0, 300)    : null,
});

// ── Modal ─────────────────────────────────────────────
const Modal = ({ mode, manager, onClose, onSave, saving, error }) => {
  const isCreate = mode === "create";
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [errors,  setErrors]  = useState({});
  const [touched, setTouched] = useState({});
  const [showPw,  setShowPw]  = useState(false);

  useEffect(() => {
    if (mode === "edit" && manager) {
      setForm({
        name:             manager.name             || "",
        email:            manager.email            || "",
        password:         "",
        phone:            manager.phone            || "",
        emergencyContact: manager.emergencyContact || "",
        address:          manager.address          || "",
        bloodGroup:       manager.bloodGroup       || "",
        sex:              manager.sex              || "",
        status:           manager.status           || "",
      });
    } else { setForm(EMPTY_FORM); }
    setErrors({});
    setTouched({});
  }, [mode, manager]);

  const handleChange = (e) => {
    const updated = { ...form, [e.target.name]: e.target.value };
    setForm(updated);
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
    setErrors(isCreate ? validateCreate(updated) : validateUpdate(updated));
  };

  const handleSubmit = () => {
    setTouched(Object.keys(form).reduce((acc, k) => ({ ...acc, [k]: true }), {}));
    const errs = isCreate ? validateCreate(form) : validateUpdate(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    if (isCreate) { onSave(form); return; }
    const payload = Object.fromEntries(
      Object.entries(form).filter(([, v]) => v !== "" && v !== null && v !== undefined)
    );
    onSave(payload);
  };

  const fe = (n) => touched[n] ? errors[n] : undefined;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="modal-title">{isCreate ? "Add New Fleet Manager" : "Edit Fleet Manager"}</div>
            <div className="modal-subtitle">{isCreate ? "Fill in the details to create a new fleet manager" : "Update fleet manager information"}</div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {error && <div className="modal-error">{error}</div>}
          <div className="form-grid">

            <Field label="Full name" name="name" value={form.name}
              onChange={handleChange} required
              placeholder="Min 2 characters" error={fe("name")} />

            <Field label="Email" name="email" value={form.email}
              onChange={handleChange} type="email" required
              placeholder="e.g. john@example.com" error={fe("email")} />

            {/* Password with show/hide toggle */}
            <div className="form-field">
              <label>Password{isCreate && <span className="req"> *</span>}</label>
              <div className="pw-wrap">
                <input type={showPw ? "text" : "password"} name="password"
                  value={form.password} onChange={handleChange}
                  autoComplete="new-password"
                  placeholder={mode === "edit" ? "Leave blank to keep current" : "Min 6 characters"}
                  className={fe("password") ? "input-error" : ""} />
                <button type="button" className="pw-toggle"
                  onClick={() => setShowPw((p) => !p)}>
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
              {fe("password") && <div className="field-error">⚠ {fe("password")}</div>}
            </div>

            <Field label="Phone" name="phone" value={form.phone}
              onChange={handleChange} required
              placeholder="10-digit Indian mobile (6-9 start)" error={fe("phone")} />

            <Field label="Emergency contact" name="emergencyContact"
              value={form.emergencyContact} onChange={handleChange}
              placeholder="10-digit Indian mobile" error={fe("emergencyContact")} />

            <Field label="Blood group" name="bloodGroup"
              value={form.bloodGroup} onChange={handleChange}
              placeholder="e.g. A+, B-, O+" error={fe("bloodGroup")} />

            <div className="form-field full">
              <label>Address</label>
              <input type="text" name="address" value={form.address}
                onChange={handleChange} autoComplete="off" placeholder="Optional"
                className={fe("address") ? "input-error" : ""} />
              {fe("address") && <div className="field-error">⚠ {fe("address")}</div>}
            </div>

            <SelectField label="Sex" name="sex" value={form.sex}
              onChange={handleChange} options={SEX_OPTIONS}
              required={isCreate} error={fe("sex")} />

            {!isCreate && (
              <SelectField label="Status" name="status" value={form.status}
                onChange={handleChange} options={STATUS_OPTIONS}
                error={fe("status")} />
            )}

          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : isCreate ? "Create Fleet Manager" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Delete Modal ───────────────────────────────────────
const DeleteModal = ({ manager, onClose, onConfirm, deleting }) => (
  <div className="modal-overlay">
    <div className="modal modal-sm">
      <div className="modal-body">
        <div className="delete-icon">🗑️</div>
        <div className="delete-title">Delete Fleet Manager</div>
        <div className="delete-message">
          Are you sure you want to delete <strong>{manager?.name}</strong>? This action cannot be undone.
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

// ── Main Page ──────────────────────────────────────────
const FleetManagers = () => {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [managers,  setManagers]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [filter,    setFilter]    = useState("ALL");
  const [modal,     setModal]     = useState(null);
  const [selected,  setSelected]  = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [deleting,  setDeleting]  = useState(false);
  const [showDel,   setShowDel]   = useState(false);
  const [modalErr,  setModalErr]  = useState("");
  const [toast,     setToast]     = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchManagers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllFleetManagers();
      setManagers(res.data?.data || []);
    } catch { showToast("Failed to load fleet managers", "error"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchManagers(); }, [fetchManagers]);

  const filtered = managers.filter((m) => {
    const q = search.toLowerCase();
    const matchSearch =
      m.name?.toLowerCase().includes(q)  ||
      m.email?.toLowerCase().includes(q) ||
      m.phone?.includes(search);
    return matchSearch && (filter === "ALL" || m.status === filter);
  });

  const handleCreate = async (form) => {
    setSaving(true); setModalErr("");
    try {
      await createFleetManager(form);
      showToast("Fleet manager created successfully");
      setModal(null); fetchManagers();
    } catch (e) { setModalErr(parseBackendError(e)); }
    finally { setSaving(false); }
  };

  const handleUpdate = async (form) => {
    setSaving(true); setModalErr("");
    try {
      await updateFleetManager(selected.fleetManagerId, form);
      showToast("Fleet manager updated successfully");
      setModal(null); fetchManagers();
    } catch (e) { setModalErr(parseBackendError(e)); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteFleetManager(selected.fleetManagerId);
      showToast("Fleet manager deleted successfully");
      setShowDel(false); fetchManagers();
    } catch (e) { showToast(parseBackendError(e), "error"); setShowDel(false); }
    finally { setDeleting(false); }
  };

  const openCreate = () => { setSelected(null); setModalErr(""); setModal("create"); };
  const openEdit   = (m) => { setSelected(m);   setModalErr(""); setModal("edit");   };
  const openDelete = (m) => { setSelected(m);   setShowDel(true);                    };

  return (
    <div className="app-shell">
      <Sidebar active="/admin/fleet-managers" collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className="app-main">
        <Navbar title="Fleet Managers" />
        <div className="app-content">

          {toast && (
            <div className={`toast toast-${toast.type}`}>
              {toast.type === "success" ? "✅" : "❌"} {toast.msg}
            </div>
          )}

          <div className="page-header">
            <div>
              <div className="page-title">Fleet Managers</div>
              <div className="page-subtitle">
                {managers.length} total · {managers.filter((m) => m.status === "ACTIVE").length} active
              </div>
            </div>
            <button className="btn-add" onClick={openCreate}>+ Add Fleet Manager</button>
          </div>

          <div className="search-bar">
            <input className="search-input" value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or phone..." />
            <div className="filter-pills">
              {STATUS_FILTERS.map((f) => (
                <button key={f}
                  className={`filter-pill${filter === f ? " active" : ""}`}
                  onClick={() => setFilter(f)}>{f}
                </button>
              ))}
            </div>
          </div>

          <div className="table-card">
            {loading ? (
              <div className="loading-state">Loading fleet managers...</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🔧</div>
                <div className="empty-title">No fleet managers found</div>
                <div className="empty-sub">
                  {search ? "Try a different search term" : "Click '+ Add Fleet Manager' to get started"}
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {["Fleet Manager", "Phone", "Emergency Contact", "Blood Group", "Sex", "Status", "Actions"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((m) => (
                      <tr key={m.fleetManagerId}>
                        <td>
                          <div className="cell-avatar">
                            <div className="fleet-avatar">{m.name?.[0]?.toUpperCase() || "F"}</div>
                            <div>
                              <div className="cell-primary">{m.name}</div>
                              <div className="cell-secondary">{m.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{m.phone            || "—"}</td>
                        <td>{m.emergencyContact || "—"}</td>
                        <td>{m.bloodGroup       || "—"}</td>
                        <td>{m.sex              || "—"}</td>
                        <td><Badge status={m.status} /></td>
                        <td>
                          <div className="action-btns">
                            <button className="btn-edit"   onClick={() => openEdit(m)}>Edit</button>
                            <button className="btn-delete" onClick={() => openDelete(m)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && filtered.length > 0 && (
            <div className="result-count">
              Showing {filtered.length} of {managers.length} fleet managers
            </div>
          )}

        </div>
      </div>

      {(modal === "create" || modal === "edit") && (
        <Modal mode={modal} manager={selected} onClose={() => setModal(null)}
          onSave={modal === "create" ? handleCreate : handleUpdate}
          saving={saving} error={modalErr} />
      )}
      {showDel && (
        <DeleteModal manager={selected} onClose={() => setShowDel(false)}
          onConfirm={handleDelete} deleting={deleting} />
      )}
    </div>
  );
};

export default FleetManagers;