import React, { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  getComplianceInspections, getComplianceVehicles,
  getComplianceMaintenancePlans, getComplianceMaintenanceRecords,
  deleteComplianceInspection, getComplianceOfficers,
  createComplianceInspection, updateComplianceInspection,
} from "../../services/complianceServices";
import Sidebar, { COMPLIANCE_NAV } from "../Common/Sidebar";
import Navbar from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/complianceDashboard.css";

const TAB_PATHS = {
  "overview"    : "/compliance/dashboard",
  "inspections" : "/compliance/inspections",
  "vehicles"    : "/compliance/vehicles",
  "maint-plans" : "/compliance/maintenance-plans",
  "maint-recs"  : "/compliance/maintenance-records",
};

const TABS = [
  { icon:"🏠", label:"Overview",       id:"overview"    },
  { icon:"🔍", label:"Inspections",    id:"inspections" },
  { icon:"🚗", label:"Vehicles",       id:"vehicles"    },
  { icon:"🛠️", label:"Maint. Plans",   id:"maint-plans" },
  { icon:"📝", label:"Maint. Records", id:"maint-recs"  },
];

const STATUSES = ["SCHEDULED","IN_PROGRESS","COMPLETED","CANCELLED"];
const fmt = d => d ? d.split("T")[0] : "—";
const getData = res => res.data?.data || res.data || [];
const BLANK = { vehicleId:"", performedAt:"", conditionRating:"", findings:"", status:"" };

const Badge = ({ status, type="insp" }) => {
  const m = {
    insp:  { SCHEDULED:"co-sch", IN_PROGRESS:"co-prog", COMPLETED:"co-done", CANCELLED:"co-can" },
    veh:   { ACTIVE:"co-done", IN_MAINTENANCE:"co-prog", INACTIVE:"co-neu", RETIRED:"co-can" },
    maint: { SCHEDULED:"co-sch", IN_PROGRESS:"co-prog", COMPLETED:"co-done", OVERDUE:"co-can", CANCELLED:"co-can" },
  };
  return <span className={`badge ${(m[type]||m.insp)[status]||"co-neu"}`}>{status?.replace(/_/g," ")||"—"}</span>;
};

const StatCard = ({ icon, label, value, color, sub, onClick }) => (
  <div className="stat-card" onClick={onClick} style={{ borderLeft:`4px solid ${color}`, cursor:"pointer" }}>
    <div className="stat-card-header"><span className="stat-card-label">{label}</span><span>{icon}</span></div>
    <div className="stat-card-value" style={{ color }}>{value ?? 0}</div>
    {sub && <div className="stat-card-sub">{sub}</div>}
  </div>
);

const Dots = ({ r }) => {
  if (!r) return <span>—</span>;
  const c = r>=4 ? "filled-high" : r>=3 ? "filled-mid" : "filled-low";
  return <span className="rating-bar">{[...Array(5)].map((_,i) => <span key={i} className={`dot${i<r?" "+c:""}`}/>)} {r}/5</span>;
};

const Empty  = ({ icon, msg }) => <div className="empty-state">{icon} {msg}</div>;
const TH     = ({ cols }) => <thead><tr>{cols.map(c => <th key={c}>{c}</th>)}</tr></thead>;
const Search = ({ val, set, placeholder, filters, fVal, setF }) => (
  <div className="search-row">
    <input className="search-input" value={val} onChange={e => set(e.target.value)} placeholder={placeholder}/>
    <div className="filter-pills">
      {filters.map(f => <button key={f} className={`filter-pill${fVal===f?" active":""}`} onClick={() => setF(f)}>{f.replace(/_/g," ")}</button>)}
    </div>
  </div>
);

const InspModal = ({ mode, insp, vehicles, officerId, onClose, onDone, showToast }) => {
  const [f, setF]     = useState(BLANK);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setF(mode==="edit" && insp
      ? { performedAt:fmt(insp.performedAt), conditionRating:insp.conditionRating||"", findings:insp.findings||"", status:insp.status||"" }
      : BLANK);
  }, [mode, insp]);

  const ch   = e => setF(p => ({ ...p, [e.target.name]: e.target.value }));
  const save = async () => {
    setBusy(true); setErr("");
    try {
      if (mode === "create") {
        await createComplianceInspection(officerId, { vehicleId:Number(f.vehicleId), performedAt:f.performedAt, conditionRating:Number(f.conditionRating), findings:f.findings.trim() });
        showToast("Created");
      } else {
        await updateComplianceInspection(insp.inspectionId, { performedAt:f.performedAt||null, conditionRating:f.conditionRating?Number(f.conditionRating):null, findings:f.findings.trim()||null, status:f.status||null });
        showToast("Updated");
      }
      onDone();
    } catch(e) { setErr(e.response?.data?.message || "Save failed"); }
    finally    { setBusy(false); }
  };

  return (
    <div className="modal-overlay"><div className="modal">
      <div className="modal-header"><b>{mode==="create" ? "Add Inspection" : "Edit Inspection"}</b><button onClick={onClose}>×</button></div>
      <div className="modal-body">
        {err && <div className="modal-error">{err}</div>}
        {mode==="create" && <div className="form-field"><label>Vehicle *</label><select name="vehicleId" value={f.vehicleId} onChange={ch}><option value="">Select</option>{vehicles.map(v => <option key={v.vehicleId} value={v.vehicleId}>{v.regNumber}</option>)}</select></div>}
        <div className="form-row">
          <div className="form-field"><label>Date *</label><input type="date" name="performedAt" value={f.performedAt} onChange={ch}/></div>
          <div className="form-field"><label>Rating (1-5) *</label><input type="number" name="conditionRating" value={f.conditionRating} onChange={ch} min="1" max="5"/></div>
        </div>
        <div className="form-field"><label>Findings *</label><textarea name="findings" value={f.findings} onChange={ch} rows={3}/></div>
        {mode==="edit" && <div className="form-field"><label>Status</label><select name="status" value={f.status} onChange={ch}><option value="">Select</option>{STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g," ")}</option>)}</select></div>}
      </div>
      <div className="modal-footer">
        <button className="btn-cancel" onClick={onClose}>Cancel</button>
        <button className="btn-save" onClick={save} disabled={busy}>{busy ? "Saving…" : mode==="create" ? "Create" : "Save"}</button>
      </div>
    </div></div>
  );
};

const DelModal = ({ name, onClose, onConfirm }) => {
  const [busy, setBusy] = useState(false);
  return (
    <div className="modal-overlay"><div className="modal modal-sm"><div className="modal-body" style={{ textAlign:"center" }}>
      <div style={{ fontSize:"2rem", marginBottom:"0.5rem" }}>🗑️</div>
      <b>Delete {name}?</b>
      <p style={{ color:"#64748b", margin:"0.5rem 0" }}>This cannot be undone.</p>
      <div className="modal-footer" style={{ justifyContent:"center" }}>
        <button className="btn-cancel" onClick={onClose}>Cancel</button>
        <button className="btn-danger" disabled={busy} onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); }}>{busy ? "Deleting…" : "Delete"}</button>
      </div>
    </div></div></div>
  );
};

const ComplianceDashboard = () => {
  const { user } = useAuth();
  const fetched  = useRef(false);

  const [tab,       setTab]       = useState("overview");
  const [collapsed, setCollapsed] = useState(false);
  const [toast,     setToast]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [officerId, setOfficerId] = useState(null);
  const [inspections, setInspections] = useState([]);
  const [vehicles,    setVehicles]    = useState([]);
  const [plans,       setPlans]       = useState([]);
  const [records,     setRecords]     = useState([]);

  const [iQ,setIQ]=useState(""); const [iF,setIF]=useState("ALL");
  const [vQ,setVQ]=useState(""); const [vF,setVF]=useState("ALL");
  const [pQ,setPQ]=useState(""); const [pF,setPF]=useState("ALL");
  const [rQ,setRQ]=useState(""); const [rF,setRF]=useState("ALL");

  const [modal,   setModal]   = useState(null);
  const [selInsp, setSelInsp] = useState(null);
  const [showDel, setShowDel] = useState(false);

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(() => setToast(null), 3000); };
  const goTab     = (id) => { setTab(id); window.history.pushState({}, "", TAB_PATHS[id]); };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const stored  = JSON.parse(localStorage.getItem("safetransit_user") || "{}");
      const offRes  = await getComplianceOfficers();
      const list    = offRes.data?.data || offRes.data || [];
      const me      = list.find(o => o.email?.toLowerCase() === stored?.email?.toLowerCase());
      const oid     = me?.officerId || me?.officer_id || null;
      setOfficerId(oid);

      const inspRes = oid ? await getComplianceInspections(oid) : null;
      const vehRes  = await getComplianceVehicles();
      const planRes = await getComplianceMaintenancePlans();
      const recRes  = await getComplianceMaintenanceRecords();

      setInspections(inspRes ? getData(inspRes) : []);
      setVehicles(getData(vehRes));
      setPlans(getData(planRes));
      setRecords(getData(recRes));
    } catch {
      showToast("Failed to load", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (!fetched.current) { fetched.current = true; fetchAll(); } }, [fetchAll]);

  const handleDelete = async () => {
    try { await deleteComplianceInspection(selInsp.inspectionId); showToast("Deleted"); setShowDel(false); fetchAll(); }
    catch { showToast("Delete failed", "error"); setShowDel(false); }
  };

  const filter = (arr, q, keys, fKey, fVal) => arr.filter(r => {
    const byStatus = fVal === "ALL" || r[fKey] === fVal;
    const bySearch = !q || keys.some(k => String(r[k]||"").toLowerCase().includes(q.toLowerCase()));
    return byStatus && bySearch;
  });

  const fInsp = filter(inspections, iQ, ["vehicleRegNumber","inspectorName","findings"], "status", iF);
  const fVeh  = filter(vehicles,    vQ, ["regNumber","fuelType"],                        "status", vF);
  const fPlan = filter(plans,       pQ, ["vehicleRegNumber","vehicleId"],                "status", pF);
  const fRec  = filter(records,     rQ, ["vehicleRegNumber","taskDescription"],          "status", rF);

  const done = inspections.filter(i => i.status==="COMPLETED").length;
  const prog = inspections.filter(i => i.status==="IN_PROGRESS").length;
  const actV = vehicles.filter(v => v.status==="ACTIVE").length;
  const over = plans.filter(p => p.status==="OVERDUE").length;
  const recD = records.filter(r => r.status==="COMPLETED").length;

  return (
    <div className="app-shell compliance-page">
      <Sidebar navItems={COMPLIANCE_NAV} collapsed={collapsed} setCollapsed={setCollapsed} onTabChange={goTab} activeTab={tab}/>
      <div className="app-main">
        <Navbar title="Compliance Officer Dashboard"/>
        <div className="app-content">

          {toast && <div className={`toast toast-${toast.type}`}>{toast.type==="success"?"✅":"❌"} {toast.msg}</div>}

          <div className="welcome-banner">
            <div><div className="welcome-title">Welcome back, {user?.name||"Officer"} 👋</div><div className="welcome-sub">Compliance Officer · SafeTransit</div></div>
            <span className="welcome-badge">📋 Compliance Officer</span>
          </div>

          <div className="co-tabs">
            {TABS.map(t => <button key={t.id} className={`co-tab${tab===t.id?" active":""}`} onClick={() => goTab(t.id)}>{t.icon} {t.label}</button>)}
          </div>

          {/* Overview */}
          {tab==="overview" && (loading
            ? <div className="skeleton-grid">{[...Array(5)].map((_,i) => <div key={i} className="skeleton-card"/>)}</div>
            : <div className="stat-grid">
                <StatCard icon="🔍" label="Total Inspections" value={inspections.length} color="#6d28d9" sub={`${done} completed`}                   onClick={() => goTab("inspections")}/>
                <StatCard icon="⚡" label="In Progress"       value={prog}               color="#d97706" sub="Active inspections"                     onClick={() => goTab("inspections")}/>
                <StatCard icon="🚗" label="Active Vehicles"   value={actV}               color="#134e4a" sub={`${vehicles.length} total`}             onClick={() => goTab("vehicles")}/>
                <StatCard icon="⚠️" label="Overdue Plans"     value={over}               color="#dc2626" sub={over>0?"Needs attention":"All on track"} onClick={() => goTab("maint-plans")}/>
                <StatCard icon="✅" label="Maint. Completed"  value={recD}               color="#16a34a" sub="Records"                                 onClick={() => goTab("maint-recs")}/>
              </div>
          )}

          {/* Inspections */}
          {tab==="inspections" && (<>
            <div className="page-header">
              <div><div className="page-title">Inspections</div><div className="page-subtitle">{inspections.length} total · {done} completed</div></div>
              <button className="btn-add" onClick={() => { setSelInsp(null); setModal("create"); }}>+ Add</button>
            </div>
            <Search val={iQ} set={setIQ} placeholder="Search vehicle, officer, findings…" filters={["ALL","SCHEDULED","IN_PROGRESS","COMPLETED","CANCELLED"]} fVal={iF} setF={setIF}/>
            <div className="table-card">
              {loading ? <div className="loading-state">Loading…</div> : fInsp.length===0 ? <Empty icon="🔍" msg="No inspections found"/> : (
                <div className="table-wrap"><table><TH cols={["Vehicle","Officer","Date","Rating","Findings","Status","Actions"]}/>
                  <tbody>{fInsp.map(i => (
                    <tr key={i.inspectionId}>
                      <td><b>{i.vehicleRegNumber||`#${i.vehicleId}`}</b><br/><small>#{i.inspectionId}</small></td>
                      <td>{i.inspectorName||"—"}</td><td>{fmt(i.performedAt)}</td><td><Dots r={i.conditionRating}/></td>
                      <td><div className="findings-text" title={i.findings}>{i.findings||"—"}</div></td>
                      <td><Badge status={i.status}/></td>
                      <td><div className="action-btns">
                        <button className="btn-edit"   onClick={() => { setSelInsp(i); setModal("edit"); }}>Edit</button>
                        <button className="btn-delete" onClick={() => { setSelInsp(i); setShowDel(true); }}>Del</button>
                      </div></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
            {!loading && fInsp.length>0 && <div className="result-count">Showing {fInsp.length} of {inspections.length}</div>}
          </>)}

          {/* Vehicles */}
          {tab==="vehicles" && (<>
            <div className="page-header"><div><div className="page-title">Vehicles</div><div className="page-subtitle">{vehicles.length} total · {actV} active</div></div></div>
            <Search val={vQ} set={setVQ} placeholder="Search reg number or fuel type…" filters={["ALL","ACTIVE","INACTIVE","IN_MAINTENANCE","RETIRED"]} fVal={vF} setF={setVF}/>
            <div className="table-card">
              {loading ? <div className="loading-state">Loading…</div> : fVeh.length===0 ? <Empty icon="🚗" msg="No vehicles found"/> : (
                <div className="table-wrap"><table><TH cols={["Vehicle","Fuel","Capacity","Status"]}/>
                  <tbody>{fVeh.map(v => (
                    <tr key={v.vehicleId}>
                      <td><b>{v.regNumber}</b><br/><small>#{v.vehicleId}</small></td>
                      <td>{v.fuelType||"—"}</td><td>{v.capacity||"—"}</td><td><Badge status={v.status} type="veh"/></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
            {!loading && fVeh.length>0 && <div className="result-count">Showing {fVeh.length} of {vehicles.length}</div>}
          </>)}

          {/* Maint Plans */}
          {tab==="maint-plans" && (<>
            <div className="page-header"><div><div className="page-title">Maintenance Plans</div><div className="page-subtitle">{plans.length} total · {over} overdue</div></div></div>
            <Search val={pQ} set={setPQ} placeholder="Search by vehicle…" filters={["ALL","SCHEDULED","IN_PROGRESS","COMPLETED","OVERDUE"]} fVal={pF} setF={setPF}/>
            <div className="table-card">
              {loading ? <div className="loading-state">Loading…</div> : fPlan.length===0 ? <Empty icon="🛠️" msg="No plans found"/> : (
                <div className="table-wrap"><table><TH cols={["Vehicle","Frequency","Next Due","Status"]}/>
                  <tbody>{fPlan.map(p => (
                    <tr key={p.planId}>
                      <td><b>{p.vehicleRegNumber||`#${p.vehicleId}`}</b><br/><small>#{p.planId}</small></td>
                      <td>{p.frequencyDays ? `Every ${p.frequencyDays} days` : "—"}</td>
                      <td><span className={p.nextDueDate && new Date(p.nextDueDate)<new Date() ? "text-red" : ""}>{p.nextDueDate ? fmt(p.nextDueDate) : "—"}</span></td>
                      <td><Badge status={p.status} type="maint"/></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
            {!loading && fPlan.length>0 && <div className="result-count">Showing {fPlan.length} of {plans.length}</div>}
          </>)}

          {/* Maint Records */}
          {tab==="maint-recs" && (<>
            <div className="page-header"><div><div className="page-title">Maintenance Records</div><div className="page-subtitle">{records.length} total · {recD} completed</div></div></div>
            <Search val={rQ} set={setRQ} placeholder="Search vehicle or task…" filters={["ALL","SCHEDULED","IN_PROGRESS","COMPLETED","CANCELLED"]} fVal={rF} setF={setRF}/>
            <div className="table-card">
              {loading ? <div className="loading-state">Loading…</div> : fRec.length===0 ? <Empty icon="📝" msg="No records found"/> : (
                <div className="table-wrap"><table><TH cols={["Vehicle","Task","By","Date","Cost","Status"]}/>
                  <tbody>{fRec.map(r => (
                    <tr key={r.maintId}>
                      <td><b>{r.vehicleRegNumber||`#${r.vehicleId}`}</b><br/><small>#{r.maintId}</small></td>
                      <td><div className="findings-text">{r.taskDescription||"—"}</div></td>
                      <td>{r.performedBy||"—"}</td><td>{fmt(r.performedAt)}</td>
                      <td>{r.cost != null ? `₹${r.cost}` : "—"}</td>
                      <td><Badge status={r.status} type="maint"/></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
            {!loading && fRec.length>0 && <div className="result-count">Showing {fRec.length} of {records.length}</div>}
          </>)}

        </div>
      </div>

      {(modal==="create"||modal==="edit") && <InspModal mode={modal} insp={selInsp} vehicles={vehicles} officerId={officerId} onClose={() => setModal(null)} showToast={showToast} onDone={() => { setModal(null); fetchAll(); }}/>}
      {showDel && <DelModal name={`Inspection #${selInsp?.inspectionId}`} onClose={() => setShowDel(false)} onConfirm={handleDelete}/>}

    </div>
  );
};

export default ComplianceDashboard;
