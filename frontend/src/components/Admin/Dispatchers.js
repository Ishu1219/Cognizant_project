import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  getAllDispatchers, createDispatcher, updateDispatcher, deleteDispatcher,
} from "../../services/adminServices";
import {
  validateName, validateEmail, validatePassword, validatePhone,
  validateBloodGroup, validateAddress, collectErrors, hasErrors, parseBackendError,
} from "../../utils/validators";
import Sidebar from "../Common/Sidebar";
import Navbar  from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/dispatchers.css";

const Badge = ({ status }) => {
  const classMap = {
    ACTIVE:     "badge badge-active",
    INACTIVE:   "badge badge-inactive",
    SUSPENDED:  "badge badge-suspended",
    TERMINATED: "badge badge-terminated",
  };
  return <span className={classMap[status] || "badge badge-inactive"}>{status}</span>;
};

const Field = ({ label, name, value, onChange, type = "text", required, placeholder, error }) => (
  <div className="form-field">
    <label>{label}{required && <span className="req"> *</span>}</label>
    <input type={type} name={name} value={value} onChange={onChange}
      autoComplete="off" placeholder={placeholder || ""}
      className={error ? "input-error" : ""} />
    {error && <div className="field-error">⚠ {error}</div>}
  </div>
);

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


// Create
const validateCreate = (f) => collectErrors({
  name:             validateName(f.name, 2, 100),
  email:            f.email    ? validateEmail(f.email)            : "Email is required",
  phone:            f.phone    ? validatePhone(f.phone)            : "Phone is required",
  password:         validatePassword(f.password, true),
  emergencyContact: f.emergencyContact ? validatePhone(f.emergencyContact) : null,
  bloodGroup:       validateBloodGroup(f.bloodGroup),
  address:          validateAddress(f.address, 0, 300),
  sex:              !f.sex     ? "Sex is required"                 : null,
});

// Update
const validateUpdate = (f) => collectErrors({
  name:             f.name             ? validateName(f.name, 2, 100)          : null,
  email:            f.email            ? validateEmail(f.email)                : null,
  phone:            f.phone            ? validatePhone(f.phone)                : null,
  password:         f.password         ? validatePassword(f.password, false)   : null,
  emergencyContact: f.emergencyContact ? validatePhone(f.emergencyContact)     : null,
  bloodGroup:       f.bloodGroup       ? validateBloodGroup(f.bloodGroup)      : null,
  address:          f.address          ? validateAddress(f.address, 0, 300)    : null,
});


const Modal = ({ mode, dispatcher, onClose, onSave, saving, error }) => {
  const isCreate = mode === "create";
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [errors,  setErrors]  = useState({});
  const [touched, setTouched] = useState({});
  const [showPw,  setShowPw]  = useState(false);

  
  useEffect(() => {
    if (mode === "edit" && dispatcher) {
      setForm({
        name:             dispatcher.name             || "",
        email:            dispatcher.email            || "",
        password:         "",
        phone:            dispatcher.phone            || "",
        emergencyContact: dispatcher.emergencyContact || "",
        address:          dispatcher.address          || "",
        bloodGroup:       dispatcher.bloodGroup       || "",
        sex:              dispatcher.sex              || "",
        status:           dispatcher.status           || "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
    setTouched({});
  }, [mode, dispatcher]);

  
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

    if (isCreate) {
      onSave(form);
    } else {
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== "" && v !== null && v !== undefined)
      );
      onSave(payload);
    }
  };

  const fe = (n) => touched[n] ? errors[n] : undefined;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="modal-title">
              {isCreate ? "Add New Dispatcher" : "Edit Dispatcher"}
            </div>
            <div className="modal-subtitle">
              {isCreate
                ? "Fill in the details to create a new dispatcher"
                : "Update dispatcher information"}
            </div>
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

            {/* Password*/}
            <div className="form-field">
              <label>Password{isCreate && <span className="req"> *</span>}</label>
              <div className="pw-wrap">
                <input
                  type={showPw ? "text" : "password"}
                  name="password" value={form.password}
                  onChange={handleChange} autoComplete="new-password"
                  placeholder={mode === "edit" ? "Leave blank to keep current" : "Min 6 characters"}
                  className={fe("password") ? "input-error" : ""}
                />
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
                onChange={handleChange} autoComplete="off"
                placeholder="Optional"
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
            {saving ? "Saving..." : isCreate ? "Create Dispatcher" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

// Delete Modal
const DeleteModal = ({ dispatcher, onClose, onConfirm, deleting }) => (
  <div className="modal-overlay">
    <div className="modal modal-sm">
      <div className="modal-body">
        <div className="delete-icon">🗑️</div>
        <div className="delete-title">Delete Dispatcher</div>
        <div className="delete-message">
          Are you sure you want to delete <strong>{dispatcher?.name}</strong>?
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

const Dispatchers = () => {
  const { user } = useAuth();
  const [collapsed,   setCollapsed]   = useState(false);
  const [dispatchers, setDispatchers] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState("");
  const [filter,      setFilter]      = useState("ALL");
  const [modal,       setModal]       = useState(null);
  const [selected,    setSelected]    = useState(null);
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [showDel,     setShowDel]     = useState(false);
  const [modalErr,    setModalErr]    = useState("");
  const [toast,       setToast]       = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchDispatchers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllDispatchers();
      setDispatchers(res.data?.data || []);
    } catch {
      showToast("Failed to load dispatchers", "error");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchDispatchers(); }, [fetchDispatchers]);

  const filtered = dispatchers.filter((d) => {
    const q = search.toLowerCase();
    const matchSearch =
      d.name?.toLowerCase().includes(q)  ||
      d.email?.toLowerCase().includes(q) ||
      d.phone?.includes(search);
    return matchSearch && (filter === "ALL" || d.status === filter);
  });

  const handleCreate = async (form) => {
    setSaving(true); setModalErr("");
    try {
      await createDispatcher(form);
      showToast("Dispatcher created successfully");
      setModal(null); fetchDispatchers();
    } catch (e) { setModalErr(parseBackendError(e)); }
    finally { setSaving(false); }
  };

  const handleUpdate = async (form) => {
    setSaving(true); setModalErr("");
    try {
      await updateDispatcher(selected.dispatcherId, form);
      showToast("Dispatcher updated successfully");
      setModal(null); fetchDispatchers();
    } catch (e) { setModalErr(parseBackendError(e)); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteDispatcher(selected.dispatcherId);
      showToast("Dispatcher deleted successfully");
      setShowDel(false); fetchDispatchers();
    } catch (e) {
      showToast(parseBackendError(e), "error");
      setShowDel(false);
    } finally { setDeleting(false); }
  };

  const openCreate = () => { setSelected(null); setModalErr(""); setModal("create"); };
  const openEdit   = (d) => { setSelected(d);   setModalErr(""); setModal("edit");   };
  const openDelete = (d) => { setSelected(d);   setShowDel(true);                    };

  return (
    <div className="app-shell">
      <Sidebar active="/admin/dispatchers" collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className="app-main">
        <Navbar title="Dispatchers" />
        <div className="app-content">

          {toast && (
            <div className={`toast toast-${toast.type}`}>
              {toast.type === "success" ? "✅" : "❌"} {toast.msg}
            </div>
          )}

          <div className="page-header">
            <div>
              <div className="page-title">Dispatchers</div>
              <div className="page-subtitle">
                {dispatchers.length} total · {dispatchers.filter((d) => d.status === "ACTIVE").length} active
              </div>
            </div>
            <button className="btn-add" onClick={openCreate}>+ Add Dispatcher</button>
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
              <div className="loading-state">Loading dispatchers...</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📡</div>
                <div className="empty-title">No dispatchers found</div>
                <div className="empty-sub">
                  {search ? "Try a different search term" : "Click '+ Add Dispatcher' to get started"}
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {["Dispatcher", "Phone", "Emergency Contact", "Blood Group", "Sex", "Status", "Actions"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((d) => (
                      <tr key={d.dispatcherId}>
                        <td>
                          <div className="cell-avatar">
                            <div className="dispatcher-avatar">
                              {d.name?.[0]?.toUpperCase() || "D"}
                            </div>
                            <div>
                              <div className="cell-primary">{d.name}</div>
                              <div className="cell-secondary">{d.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{d.phone            || "—"}</td>
                        <td>{d.emergencyContact || "—"}</td>
                        <td>{d.bloodGroup       || "—"}</td>
                        <td>{d.sex              || "—"}</td>
                        <td><Badge status={d.status} /></td>
                        <td>
                          <div className="action-btns">
                            <button className="btn-edit"   onClick={() => openEdit(d)}>Edit</button>
                            <button className="btn-delete" onClick={() => openDelete(d)}>Delete</button>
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
              Showing {filtered.length} of {dispatchers.length} dispatchers
            </div>
          )}

        </div>
      </div>

      {(modal === "create" || modal === "edit") && (
        <Modal mode={modal} dispatcher={selected}
          onClose={() => setModal(null)}
          onSave={modal === "create" ? handleCreate : handleUpdate}
          saving={saving} error={modalErr} />
      )}

      {showDel && (
        <DeleteModal dispatcher={selected}
          onClose={() => setShowDel(false)}
          onConfirm={handleDelete}
          deleting={deleting} />
      )}
    </div>
  );
};

export default Dispatchers;