// src/components/FleetManager/FleetDashboard.js
import React, { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getAllVehicles,
  getAllMaintenancePlans,
  getAllMaintenanceRecords,
} from "../../services/fleetServices";
import Sidebar, { FLEET_NAV } from "../Common/Sidebar";
import Navbar from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/fleetDashboard.css";
 
// ── Helper ────────────────────────────────────────────
const fmt = d => d ? d.split("T")[0] : "—";
 
// ── Badge ─────────────────────────────────────────────
const Badge = ({ status, type = "plan" }) => {
  const maps = {
    plan: { SCHEDULED:"fm-sch", IN_PROGRESS:"fm-prog", COMPLETED:"fm-done", OVERDUE:"fm-over", CANCELLED:"fm-can" },
    rec:  { SCHEDULED:"fm-sch", IN_PROGRESS:"fm-prog", COMPLETED:"fm-done", CANCELLED:"fm-can" },
    veh:  { ACTIVE:"fm-done",   INACTIVE:"fm-neu",     IN_MAINTENANCE:"fm-prog", RETIRED:"fm-can" },
  };
  return (
    <span className={`badge ${(maps[type] || maps.plan)[status] || "fm-neu"}`}>
      {status?.replace(/_/g, " ") || "—"}
    </span>
  );
};
 
// ── Stat Card ─────────────────────────────────────────
const StatCard = ({ icon, label, value, sub, color, iconBg, onClick }) => (
  <div
    className="fm-stat-card"
    style={{ "--accent": color, "--icon-bg": iconBg, cursor: onClick ? "pointer" : "default" }}
    onClick={onClick}
  >
    <div className="fm-stat-icon">{icon}</div>
    <div className="fm-stat-body">
      <div className="fm-stat-value">{value ?? "—"}</div>
      <div className="fm-stat-label">{label}</div>
      {sub && <div className="fm-stat-sub">{sub}</div>}
    </div>
  </div>
);
 
// ── Empty State ───────────────────────────────────────
const Empty = ({ icon, title }) => (
  <div className="empty-state">
    <div className="empty-icon">{icon}</div>
    <div className="empty-title">{title}</div>
  </div>
);
 
// ── Main Component ────────────────────────────────────
const FleetDashboard = () => {
  const navigate  = useNavigate();
  const { user }  = useAuth();
  const fetched   = useRef(false);
 
  const [collapsed, setCollapsed] = useState(false);
  const [loading,   setLoading]   = useState(true);
  const [vehicles,  setVehicles]  = useState([]);
  const [plans,     setPlans]     = useState([]);
  const [records,   setRecords]   = useState([]);
 
  const ext = res => {
    const b = res?.data;
    return Array.isArray(b) ? b : Array.isArray(b?.data) ? b.data : [];
  };
 
  const fetchAll = useCallback(async () => {
    try {
      // STEP 1: Fetch all vehicles
      const vRes = await getAllVehicles();
      setVehicles(ext(vRes));
 
      // STEP 2: Fetch all maintenance plans
      const pRes = await getAllMaintenancePlans();
      setPlans(ext(pRes));
 
      // STEP 3: Fetch all maintenance records
      const rRes = await getAllMaintenanceRecords();
      setRecords(ext(rRes));
 
    } catch (error) {
      console.error("Error loading fleet dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);
 
  useEffect(() => {
    if (!fetched.current) { fetched.current = true; fetchAll(); }
  }, [fetchAll]);
 
  // ── Stats ─────────────────────────────────────────
  const S = {
    totalVehicles:  vehicles.length,
    activeVehicles: vehicles.filter(v => v.status === "ACTIVE").length,
    vehMaint:       vehicles.filter(v => v.status === "IN_MAINTENANCE").length,
    totalPlans:     plans.length,
    overduePlans:   plans.filter(p => p.status === "OVERDUE").length,
    totalRecords:   records.length,
    recDone:        records.filter(r => r.status === "COMPLETED").length,
  };
 
  if (loading) return <div className="loading-state">Loading…</div>;
 
  return (
    <div className="app-shell">
 
      <Sidebar navItems={FLEET_NAV} collapsed={collapsed} setCollapsed={setCollapsed} />
 
      <div className="app-main">
        <Navbar title="Fleet Manager Dashboard" />
 
        <div className="app-content">
 
          {/* ── Welcome Banner ── */}
          <div className="fm-welcome-banner">
            <div className="fm-welcome-left">
              <div className="fm-welcome-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "F"}
              </div>
              <div>
                <div className="fm-welcome-title">
                  Welcome back, {user?.name || "Fleet Manager"}
                </div>
                <div className="fm-welcome-sub">
                  Fleet Manager · SafeTransit Fleet Management
                </div>
              </div>
            </div>
            <div className="fm-welcome-badge">🚌 Fleet Manager</div>
          </div>
 
          {/* ── Stat Cards — 4 on top, 2 on bottom ── */}
          <div className="fm-stat-grid">
            <StatCard
              icon="🚗" label="Total Vehicles"
              value={S.totalVehicles}
              sub={`${S.activeVehicles} active`}
              color="#134e4a" iconBg="rgba(19,78,74,0.08)"
              onClick={() => navigate("/fleet/vehicles")}
            />
            <StatCard
              icon="✅" label="Active Vehicles"
              value={S.activeVehicles}
              sub="currently operational"
              color="#16a34a" iconBg="rgba(22,163,74,0.08)"
              onClick={() => navigate("/fleet/vehicles")}
            />
            <StatCard
              icon="🔧" label="In Maintenance"
              value={S.vehMaint}
              sub="under service"
              color="#0891b2" iconBg="rgba(8,145,178,0.08)"
              onClick={() => navigate("/fleet/vehicles")}
            />
            <StatCard
              icon="⚠️" label="Overdue Plans"
              value={S.overduePlans}
              sub="require attention"
              color="#dc2626" iconBg="rgba(220,38,38,0.08)"
              onClick={() => navigate("/fleet/maintenance-plans")}
            />
            <StatCard
              icon="📋" label="Maintenance Plans"
              value={S.totalPlans}
              sub={`${plans.filter(p => p.status === "COMPLETED").length} completed`}
              color="#6d28d9" iconBg="rgba(109,40,217,0.08)"
              onClick={() => navigate("/fleet/maintenance-plans")}
            />
            <StatCard
              icon="📝" label="Maintenance Records"
              value={S.totalRecords}
              sub={`${S.recDone} completed`}
              color="#d97706" iconBg="rgba(217,119,6,0.08)"
              onClick={() => navigate("/fleet/maintenance-records")}
            />
          </div>
 
          {/* ── Two Recent Tables Side by Side ── */}
          <div className="fm-tables-grid">
 
            {/* Recent Maintenance Plans */}
            <div>
              <div className="fm-section-title">Recent Maintenance Plans</div>
              <div className="table-card">
                {plans.length === 0
                  ? <Empty icon="🛠️" title="No maintenance plans yet" />
                  : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Vehicle</th>
                            <th>Next Due</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...plans].reverse().slice(0, 3).map(p => (
                            <tr key={p.planId}>
                              <td>
                                <div className="cell-primary">{p.vehicleRegNumber || `#${p.vehicleId}`}</div>
                                <div className="cell-secondary">
                                  {p.frequencyDays ? `Every ${p.frequencyDays} days` : "—"}
                                </div>
                              </td>
                              <td>
                                <span className={p.nextDueDate && new Date(p.nextDueDate) < new Date() ? "fm-overdue-date" : ""}>
                                  {p.nextDueDate ? fmt(p.nextDueDate) : "—"}
                                </span>
                              </td>
                              <td><Badge status={p.status} type="plan" /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
 
              </div>
            </div>
 
            {/* Recent Maintenance Records */}
            <div>
              <div className="fm-section-title">Recent Maintenance Records</div>
              <div className="table-card">
                {records.length === 0
                  ? <Empty icon="📝" title="No maintenance records yet" />
                  : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Vehicle</th>
                            <th>Date</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...records].reverse().slice(0, 3).map(r => (
                            <tr key={r.maintId}>
                              <td>
                                <div className="cell-primary">{r.vehicleRegNumber || `#${r.vehicleId}`}</div>
                                <div className="cell-secondary">{r.taskDescription || "—"}</div>
                              </td>
                              <td>{fmt(r.performedAt)}</td>
                              <td><Badge status={r.status} type="rec" /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
 
              </div>
            </div>
 
          </div>
 
 
 
        </div>
      </div>
    </div>
  );
};
 
export default FleetDashboard;