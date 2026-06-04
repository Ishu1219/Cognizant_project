import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getAllDrivers, getAllVehicles, getAllDispatchers,
  getAllFleetManagers, getAllRoutes, getAllAssignments,
  getAllMaintenancePlans, getAllInspections, getOverduePlans,
  getAllPassengers,
} from "../../services/adminServices";

import Sidebar from "../Common/Sidebar";
import Navbar from "../Common/Navbar";

import "../../assets/styles/layout.css";
import "../../assets/styles/dashboard.css";


const get = (res) =>
  res.status === "fulfilled" ? (res.value?.data?.data ?? []) : [];

const getRoutes = (res) =>
  res.status === "fulfilled" ? (res.value?.data ?? []) : [];

const StatCard = ({ icon, label, value, color, sub, subClass, onClick }) => (
  <div className="stat-card" onClick={onClick}
    style={{ borderLeft: `4px solid ${color}`, cursor: onClick ? "pointer" : "default" }}>
    <div className="stat-card-header">
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-icon">{icon}</div>
    </div>
    <div className="stat-card-value" style={{ color }}>{value ?? "—"}</div>
    {sub && <div className={`stat-card-sub ${subClass || ""}`}>{sub}</div>}
  </div>
);


const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);// sidebar expanded or collapsed
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({}); //holding all count numbers
  const [overdue, setOverdue] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const [
          driversRes, vehiclesRes, dispatchersRes,
          fleetRes, routesRes, assignRes,
          maintRes, inspRes, overdueRes, passRes,
        ] = await Promise.allSettled([
          getAllDrivers(), getAllVehicles(), getAllDispatchers(),
          getAllFleetManagers(), getAllRoutes(), getAllAssignments(),
          getAllMaintenancePlans(), getAllInspections(), getOverduePlans(),
          getAllPassengers(),
        ]);

        const drivers = get(driversRes);
        const vehicles = get(vehiclesRes);
        const dispatchers = get(dispatchersRes);
        const fleet = get(fleetRes);
        const routes = getRoutes(routesRes);
        const assigns = get(assignRes);
        const maints = get(maintRes);
        const insps = get(inspRes);
        const od = get(overdueRes);
        const passengers = get(passRes);

        setStats({
          drivers: drivers.length,
          vehicles: vehicles.length,
          dispatchers: dispatchers.length,
          fleet: fleet.length,
          routes: routes.filter(r => r.routeStatus === "ACTIVE").length,
          assignments: assigns.length,
          passengers: passengers.length,
          inspections: insps.length,
          maintPlans: maints.length,
        });
        setOverdue(od.length);



      } catch (err) {
        console.error("Dashboard error", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="app-shell">
      <Sidebar
        active="/admin/dashboard"
        collapsed={collapsed} 
        setCollapsed={setCollapsed}
        role={user?.role}
      />

      <div className="app-main">
       
        <Navbar />

        <div className="app-content">

         
          {overdue > 0 && (
            <div className="overdue-alert">
              <span className="overdue-alert-icon">⚠️</span>
              <span>
                {overdue} maintenance plan{overdue > 1 ? "s are" : " is"} overdue — {" "}
                <span
                  className="overdue-alert-link"
                  onClick={() => navigate("/admin/maintenance-plans")}
                >
                  Review now
                </span>
              </span>
            </div>
          )}

         
          {loading ? (
            <div className="skeleton-grid">
              {[...Array(9)].map((_, i) => <div key={i} className="skeleton-card" />)}
            </div>
          ) : (
            <div className="stat-grid">
              <StatCard icon="🚌" label="Total Drivers"
                value={stats.drivers} color="#134e4a"
                onClick={() => navigate("/admin/drivers")} />
              <StatCard icon="🚗" label="Total Vehicles"
                value={stats.vehicles} color="#0891b2"
                onClick={() => navigate("/admin/vehicles")} />
              <StatCard icon="🧍" label="Passengers"
                value={stats.passengers} color="#7c3aed"
                onClick={() => navigate("/admin/passengers")} />
              <StatCard icon="📡" label="Dispatchers"
                value={stats.dispatchers} color="#f0a500"
                onClick={() => navigate("/admin/dispatchers")} />
              <StatCard icon="🔧" label="Fleet Managers"
                value={stats.fleet} color="#16a34a"
                onClick={() => navigate("/admin/fleet-managers")} />
              <StatCard icon="🗺️" label="Active Routes"
                value={stats.routes} color="#dc2626"
                onClick={() => navigate("/admin/routes")} />
              <StatCard icon="📌" label="Assignments"
                value={stats.assignments} color="#6d28d9"
                onClick={() => navigate("/admin/driver-assignments")} />
              <StatCard icon="🔍" label="Inspections"
                value={stats.inspections} color="#0f766e"
                onClick={() => navigate("/admin/inspection-records")} />
              <StatCard icon="🛠️" label="Maintenance Plans"
                value={stats.maintPlans} color="#f0a500"
                sub={overdue > 0 ? `${overdue} overdue` : "All up to date"}
                subClass={overdue > 0 ? "overdue" : "ok"}
                onClick={() => navigate("/admin/maintenance-plans")} />
            </div>
          )}


        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;