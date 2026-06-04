import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getAllRoutes,
  getAllRouteSchedules,
  getAllAssignments,
  getAllDrivers,
  getAllVehicles,
} from "../../services/dispatcherServices";
import Sidebar from "../Common/Sidebar";
import Navbar  from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/dashboard.css";

 
// ── Stat Card ─────────────────────────────────────────
const StatCard = ({ icon, label, value, color, sub, onClick }) => (
<div
    className="stat-card"
    onClick={onClick}
    style={{ borderLeft: `4px solid ${color}`, cursor: onClick ? "pointer" : "default" }}
>
<div className="stat-card-header">
<div className="stat-card-label">{label}</div>
<div className="stat-card-icon">{icon}</div>
</div>
<div className="stat-card-value" style={{ color }}>{value ?? "—"}</div>
    {sub && <div className="stat-card-sub">{sub}</div>}
</div>
);
 

// ── Safe data extractor ───────────────────────────────
const extract = (res) =>
  res.status === "fulfilled"
    ? (res.value?.data?.data ?? res.value?.data ?? [])
    : [];
 
// ── Main Component ────────────────────────────────────
const DispatcherDashboard = () => {
  const navigate       = useNavigate();
  const { user }       = useAuth();
  const hasFetched     = useRef(false);
 
  const [collapsed,      setCollapsed]      = useState(false);
  const [loading,        setLoading]        = useState(true);
  const [stats,          setStats]          = useState({});
  
 
  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
 
    (async () => {
      try {
        const [routesRes, schedulesRes, assignsRes, driversRes, vehiclesRes] =
          await Promise.allSettled([
            getAllRoutes(),
            getAllRouteSchedules(),
            getAllAssignments(),
            getAllDrivers(),
            getAllVehicles(),
          ]);
 
        // Routes — active only
        const allRoutes = extract(routesRes);
        const activeRoutes = Array.isArray(allRoutes)
          ? allRoutes.filter(r => r.routeStatus === "ACTIVE")
          : [];
 
        const schedules = extract(schedulesRes);
        const assigns   = extract(assignsRes);
        const drivers   = extract(driversRes);
        const vehicles  = extract(vehiclesRes);
 
        setStats({
          routes:    activeRoutes.length,
          schedules: schedules.length,
          assigns:   assigns.length,
          drivers:   drivers.length,
          vehicles:  vehicles.length,
        });
 
        
 
      } catch (err) {
        console.error("Dispatcher dashboard error:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
 
  return (
<div className="app-shell">
<Sidebar
        active="/dispatcher/dashboard"
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        role={user?.role}
      />
 
      <div className="app-main">
<Navbar title="Dispatcher Dashboard" />
 
        <div className="app-content">
 
          {/* ── Stat Cards ── */}
          {loading ? (
<div className="skeleton-grid">
              {[...Array(5)].map((_, i) => <div key={i} className="skeleton-card" />)}
</div>
          ) : (
<div className="stat-grid">
<StatCard
                icon="🗺️" label="Active Routes"
                value={stats.routes} color="#134e4a"
                onClick={() => navigate("/dispatcher/routes")}
              />
<StatCard
                icon="🕐" label="Route Schedules"
                value={stats.schedules} color="#0891b2"
                onClick={() => navigate("/dispatcher/schedules")}
              />
<StatCard
                icon="📌" label="Driver Assignments"
                value={stats.assigns} color="#6d28d9"
                onClick={() => navigate("/dispatcher/assignments")}
              />
<StatCard
                icon="🚌" label="Total Drivers"
                value={stats.drivers} color="#16a34a"
                sub="View only"
              />
<StatCard
                icon="🚗" label="Total Vehicles"
                value={stats.vehicles} color="#f0a500"
                sub="View only"
              />
</div>
          )}
 
</div>
       
 
        </div>
</div>

  );
};
 
export default DispatcherDashboard;