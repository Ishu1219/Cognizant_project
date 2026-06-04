 
// src/components/Passenger/PassengerMyReports.js
import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getMyReports, createReport, updateReport, deleteMyReport, getPassengerProfile } from "../../services/passengerServices";
import Sidebar,{PASSENGER_NAV} from "../Common/Sidebar";
import Navbar from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/dashboard.css";
import "../../assets/styles/passengerDashboard.css";
 
// ── Status Badge ──────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const classMap = {
    SUBMITTED: "badge badge-report-submitted",
    VERIFIED:  "badge badge-report-reviewed",
    DELETED:   "badge badge-report-deleted",
  };
  return <span className={classMap[status] || "badge badge-report-pending"}>{status ? status.replace(/_/g, " ") : "—"}</span>;
};
 
// ── Delete Modal ──────────────────────────────────────────────────
const DeleteModal = ({ report, onClose, onConfirm, deleting }) => (
  <div className="modal-overlay">
    <div className="modal modal-sm">
      <div className="modal-body">
        <div className="delete-icon">🗑️</div>
        <div className="delete-title">Delete Report</div>
        <div className="delete-message">
          Are you sure you want to delete report <strong>#{report?.reportId}</strong>? This action cannot be undone.
        </div>
        <div className="modal-footer modal-footer-center">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm} disabled={deleting}>{deleting ? "Deleting..." : "Delete"}</button>
        </div>
      </div>
    </div>
  </div>
);
 
// ── View Modal ────────────────────────────────────────────────────
const ViewModal = ({ report, onClose }) => (
  <div className="modal-overlay">
    <div className="modal">
      <div className="modal-header">
        <div>
          <div className="modal-title">Report #{report?.reportId}</div>
          <div className="modal-subtitle">Schedule #{report?.scheduleId || "—"} · Filed on {report?.createdAt ? new Date(report.createdAt).toLocaleDateString() : "—"}</div>
        </div>
        <button className="modal-close" onClick={onClose}>×</button>
      </div>
      <div className="modal-body">
        <div className="form-grid">
          <div className="form-field"><label>Category</label><input readOnly value={report?.category || "—"} /></div>
          <div className="form-field"><label>Status</label><input readOnly value={(report?.status || "—").replace(/_/g, " ")} /></div>
          <div className="form-field"><label>Schedule ID</label><input readOnly value={report?.scheduleId || "—"} /></div>
          <div className="form-field"><label>Submitted On</label><input readOnly value={report?.createdAt ? new Date(report.createdAt).toLocaleString() : "—"} /></div>
          <div className="form-field full"><label>Description</label><textarea readOnly rows={4} value={report?.description || "—"} style={{ resize: "none" }} /></div>
          <div className="form-field full">
            <label>Attached Photo</label>
            {report?.photoPath
              ? <img src={`http://localhost:9090/passenger-reports/photo?path=${encodeURIComponent(report.photoPath)}`} alt="attachment" className="photo-view-img" />
              : <div className="photo-empty">No photo attached</div>}
          </div>
        </div>
      </div>
      <div className="modal-footer"><button className="btn-save" onClick={onClose}>Close</button></div>
    </div>
  </div>
);
 
// ── New Report Modal ──────────────────────────────────────────────
const CATEGORIES = ["Delay", "Overcrowding", "Unsafe Driving", "Vehicle Condition", "Staff Behavior", "Route Issue", "Other"];
 
const NewReportModal = ({ onClose, onSubmit, submitting }) => {
  const [category,    setCategory]    = useState("");
  const [scheduleId,  setScheduleId]  = useState("");
  const [description, setDescription] = useState("");
  const [photoFile,   setPhotoFile]   = useState(null);
  const [previewUrl,  setPreviewUrl]  = useState(null);
  const [errors,      setErrors]      = useState({});
 
  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };
 
  const handleSubmit = () => {
    const e = {};
    if (!category)                                          e.category    = "Please select a category";
    if (!scheduleId || isNaN(scheduleId) || scheduleId < 1) e.scheduleId  = "Please enter a valid Schedule ID";
    if (!description || description.trim().length < 5)      e.description = "Description must be at least 5 characters";
    if (Object.keys(e).length) { setErrors(e); return; }
    onSubmit({ category, scheduleId: Number(scheduleId), description }, photoFile);
  };
 
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div><div className="modal-title">File a New Report</div><div className="modal-subtitle">Describe your issue and we'll review it shortly</div></div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-field">
              <label>Category <span className="req">*</span></label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={errors.category ? "has-error" : ""}>
                <option value="">Select category…</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <div className="field-error">{errors.category}</div>}
            </div>
            <div className="form-field">
              <label>Schedule ID <span className="req">*</span></label>
              <input type="number" min="1" value={scheduleId} onChange={(e) => setScheduleId(e.target.value)} placeholder="Enter Schedule ID from your ticket" className={errors.scheduleId ? "has-error" : ""} />
              {errors.scheduleId && <div className="field-error">{errors.scheduleId}</div>}
            </div>
            <div className="form-field full">
              <label>Description <span className="req">*</span></label>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue in detail…" className={errors.description ? "has-error" : ""} style={{ resize: "vertical" }} />
              {errors.description && <div className="field-error">{errors.description}</div>}
            </div>
            <div className="form-field full">
              <label>Photo <span className="optional">(optional)</span></label>
              {previewUrl ? (
                <div className="photo-preview-card">
                  <img src={previewUrl} alt="preview" className="photo-preview-img" />
                  <div className="photo-preview-info">
                    <div className="photo-preview-name">📎 {photoFile?.name}</div>
                    <button className="photo-remove-btn" onClick={() => { setPhotoFile(null); setPreviewUrl(null); }}>✕ Remove</button>
                  </div>
                </div>
              ) : (
                <label htmlFor="new-photo" className="photo-upload-trigger">
                  <input type="file" accept="image/*" id="new-photo" style={{ display: "none" }} onChange={handlePhoto} />
                  <div className="photo-upload-trigger-inner">
                    <span className="photo-upload-trigger-icon">🖼️</span>
                    <div className="photo-upload-trigger-text">
                      <span className="photo-upload-trigger-main">Upload Photo</span>
                      <span className="photo-upload-trigger-sub">JPG, PNG, WEBP · Max 10MB</span>
                    </div>
                    <span className="photo-upload-trigger-btn">Browse</span>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={handleSubmit} disabled={submitting}>{submitting ? "Submitting…" : "Submit Report"}</button>
        </div>
      </div>
    </div>
  );
};
 
// ── Edit Modal ────────────────────────────────────────────────────
const EditModal = ({ report, onClose, onSubmit, submitting }) => {
  const [category,    setCategory]    = useState(report?.category    || "");
  const [scheduleId,  setScheduleId]  = useState(report?.scheduleId  ? String(report.scheduleId) : "");
  const [description, setDescription] = useState(report?.description || "");
  const [photoFile,   setPhotoFile]   = useState(null);
  const [previewUrl,  setPreviewUrl]  = useState(null);
  const [errors,      setErrors]      = useState({});
 
  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };
 
  const handleSubmit = () => {
    const e = {};
    if (!category)                                          e.category    = "Please select a category";
    if (!scheduleId || isNaN(scheduleId) || scheduleId < 1) e.scheduleId  = "Please enter a valid Schedule ID";
    if (!description || description.trim().length < 5)      e.description = "Description must be at least 5 characters";
    if (Object.keys(e).length) { setErrors(e); return; }
    onSubmit({ category, scheduleId: Number(scheduleId), description }, photoFile);
  };
 
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div><div className="modal-title">Edit Report #{report?.reportId}</div><div className="modal-subtitle">Update your report details</div></div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-field">
              <label>Category <span className="req">*</span></label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={errors.category ? "has-error" : ""}>
                <option value="">Select category…</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <div className="field-error">{errors.category}</div>}
            </div>
            <div className="form-field">
              <label>Schedule ID <span className="req">*</span></label>
              <input type="number" min="1" value={scheduleId} onChange={(e) => setScheduleId(e.target.value)} placeholder="Enter Schedule ID" className={errors.scheduleId ? "has-error" : ""} />
              {errors.scheduleId && <div className="field-error">{errors.scheduleId}</div>}
            </div>
            <div className="form-field full">
              <label>Description <span className="req">*</span></label>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue…" className={errors.description ? "has-error" : ""} style={{ resize: "vertical" }} />
              {errors.description && <div className="field-error">{errors.description}</div>}
            </div>
            <div className="form-field full">
              <label>Photo <span className="optional">(leave empty to keep existing)</span></label>
              {previewUrl ? (
                <div className="photo-preview-card">
                  <img src={previewUrl} alt="preview" className="photo-preview-img" />
                  <div className="photo-preview-info">
                    <div className="photo-preview-name">📎 {photoFile?.name}</div>
                    <button className="photo-remove-btn" onClick={() => { setPhotoFile(null); setPreviewUrl(null); }}>✕ Remove</button>
                  </div>
                </div>
              ) : (
                <label htmlFor="edit-photo" className="photo-upload-trigger">
                  <input type="file" accept="image/*" id="edit-photo" style={{ display: "none" }} onChange={handlePhoto} />
                  <div className="photo-upload-trigger-inner">
                    <span className="photo-upload-trigger-icon">🖼️</span>
                    <div className="photo-upload-trigger-text">
                      <span className="photo-upload-trigger-main">Upload Photo</span>
                      <span className="photo-upload-trigger-sub">JPG, PNG, WEBP · Max 10MB</span>
                    </div>
                    <span className="photo-upload-trigger-btn">Browse</span>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={handleSubmit} disabled={submitting}>{submitting ? "Saving…" : "Save Changes"}</button>
        </div>
      </div>
    </div>
  );
};
 
// ── Main Page ─────────────────────────────────────────────────────
const STATUS_FILTERS = ["ALL", "SUBMITTED", "VERIFIED"];
 
const PassengerMyReports = () => {
  const { user } = useAuth();
 
  const [collapsed,   setCollapsed]   = useState(false);
  const [passengerId, setPassengerId] = useState(null);
  const [reports,     setReports]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState("");
  const [filter,      setFilter]      = useState("ALL");
  const [selected,    setSelected]    = useState(null);
  const [showView,    setShowView]    = useState(false);
  const [showDel,     setShowDel]     = useState(false);
  const [showNew,     setShowNew]     = useState(false);
  const [showEdit,    setShowEdit]    = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const [editing,     setEditing]     = useState(false);
  const [toast,       setToast]       = useState(null);
 
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
 
  // STEP 1: On page load — get the real passengerId from the passenger table
  useEffect(() => {
    const loadPassenger = async () => {
      try {
        const res = await getPassengerProfile();
        const allPassengers = res.data.data;
        const me = allPassengers.find((p) => p.email === user.email);
        setPassengerId(me.passengerId);
      } catch {
        showToast("Could not load your profile", "error");
      }
    };
    loadPassenger();
  }, []);
 
  // STEP 2: Once passengerId is set, fetch this passenger's reports
  useEffect(() => {
    if (passengerId) fetchReports();
  }, [passengerId]);
 
  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await getMyReports(passengerId);
      setReports(res.data.data);
    } catch {
      showToast("Failed to load reports", "error");
    } finally {
      setLoading(false);
    }
  };
 
  // Filter the reports list based on search text and status filter
  const filtered = reports.filter((r) => {
    const matchSearch =
      r.description?.toLowerCase().includes(search.toLowerCase()) ||
      r.category?.toLowerCase().includes(search.toLowerCase()) ||
      String(r.reportId).includes(search);
    const matchFilter = filter === "ALL" || r.status === filter;
    return matchSearch && matchFilter;
  });
 
  // Delete a report
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteMyReport(selected.reportId);
      showToast("Report deleted successfully");
      setShowDel(false);
      fetchReports();
    } catch {
      showToast("Failed to delete report", "error");
    } finally {
      setDeleting(false);
    }
  };
 
  // Create a new report
  const handleCreate = async (formData, photoFile) => {
    setSubmitting(true);
    try {
      await createReport(passengerId, formData, user.email, photoFile);
      showToast("Report submitted successfully!");
      setShowNew(false);
      fetchReports();
    } catch {
      showToast("Failed to submit report", "error");
    } finally {
      setSubmitting(false);
    }
  };
 
  // Edit an existing report
  const handleEdit = async (formData, photoFile) => {
    setEditing(true);
    try {
      await updateReport(passengerId, selected.reportId, formData, user.email, photoFile);
      showToast("Report updated successfully!");
      setShowEdit(false);
      fetchReports();
    } catch {
      showToast("Failed to update report", "error");
    } finally {
      setEditing(false);
    }
  };
 
  return (
    <div className="app-shell">
      <Sidebar
        navItems={PASSENGER_NAV}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />
      <div className="app-main">
        <Navbar title="My Reports" />
 
        <div className="app-content">
 
          {/* Toast notification */}
          {toast && (
            <div className={`toast toast-${toast.type}`}>
              {toast.type === "success" ? "✅" : "❌"} {toast.msg}
            </div>
          )}
 
          {/* Page header */}
          <div className="page-header">
            <div>
              <div className="page-title">My Reports</div>
              <div className="page-subtitle">{reports.length} total reports submitted</div>
            </div>
            <button className="btn-primary" onClick={() => setShowNew(true)}>+ New Report</button>
          </div>
 
          {/* Search bar + status filter buttons */}
          <div className="search-bar">
            <input className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by description, category or report ID…" />
            <div className="filter-pills">
              {STATUS_FILTERS.map((f) => (
                <button key={f} className={`filter-pill${filter === f ? " active" : ""}`} onClick={() => setFilter(f)}>
                  {f.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>
 
          {/* Reports table */}
          <div className="table-card">
            {loading ? (
              <div className="loading-state">Loading your reports…</div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <div className="empty-title">No reports found</div>
                <div className="empty-sub">{search ? "Try a different search term" : "Click '+ New Report' to file your first report"}</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Report</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Schedule</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <tr key={r.reportId}>
                        <td>#{r.reportId}</td>
                        <td><span className="category-badge">{r.category || "—"}</span></td>
                        <td><div className="report-description">{r.description || "—"}</div></td>
                        <td>{r.scheduleId ? `#${r.scheduleId}` : "—"}</td>
                        <td><StatusBadge status={r.status} /></td>
                        <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}</td>
                        <td>
                          <div className="action-btns">
                            <button className="btn-edit" onClick={() => { setSelected(r); setShowView(true); }}>View</button>
                            <button className="btn-edit" style={{ background: "#0891b2", color: "#fff" }} onClick={() => { setSelected(r); setShowEdit(true); }}>Edit</button>
                            <button className="btn-delete" onClick={() => { setSelected(r); setShowDel(true); }}>Delete</button>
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
            <div className="result-count">Showing {filtered.length} of {reports.length} reports</div>
          )}
 
        </div>
      </div>
 
      {/* Modals — only shown when their flag is true */}
      {showView && <ViewModal    report={selected} onClose={() => setShowView(false)} />}
      {showEdit && <EditModal    report={selected} onClose={() => setShowEdit(false)} onSubmit={handleEdit}   submitting={editing} />}
      {showDel  && <DeleteModal  report={selected} onClose={() => setShowDel(false)}  onConfirm={handleDelete} deleting={deleting} />}
      {showNew  && <NewReportModal                 onClose={() => setShowNew(false)}  onSubmit={handleCreate} submitting={submitting} />}
    </div>
  );
};
 
export default PassengerMyReports;