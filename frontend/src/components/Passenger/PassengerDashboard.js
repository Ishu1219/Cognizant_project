// src/pages/PassengerDashboard.js
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getAllRouteSchedules,
  getMyReports,
  getPassengerProfile,
} from "../../services/passengerServices";
import Sidebar,{PASSENGER_NAV} from "../Common/Sidebar";
import Navbar from "../Common/Navbar";
import "../../assets/styles/layout.css";
import "../../assets/styles/dashboard.css";
import "../../assets/styles/passengerDashboard.css";
 
// ─── StatCard UI component (unchanged) ───────────────────────────
const StatCard = ({ icon, label, value, color, sub, subClass, onClick }) => (
  <div
    className="stat-card"
    onClick={onClick}
    style={{ borderLeft: `4px solid ${color}`, cursor: onClick ? "pointer" : "default" }}
  >
    <div className="stat-card-header">
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-icon">{icon}</div>
    </div>
    <div className="stat-card-value" style={{ color }}>{value !== undefined ? value : "—"}</div>
    {sub && <div className={`stat-card-sub ${subClass || ""}`}>{sub}</div>}
  </div>
);
 
// ─── Main Dashboard component ─────────────────────────────────────
const PassengerDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
 
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
 
  // We store the 4 numbers shown on the stat cards
  const [stats, setStats] = useState({
    schedules: 0,
    reports: 0,
    pending: 0,
  });
 
  // ── Fetch data when the page loads ──────────────────────────────
  useEffect(() => {
    fetchDashboardData();
  }, []); // empty array = run once on page load
 
  const fetchDashboardData = async () => {
    try {
      // STEP 1: Get all passengers and find OUR passenger record
      // Why? Because user.userId is the login ID, not the passenger table ID.
      // We need the passenger table ID to fetch our reports.
      const profileResponse = await getPassengerProfile();
      const allPassengers = profileResponse.data.data; // array of all passengers
      const myProfile = allPassengers.find((p) => p.email === user.email); // find me by email
      const passengerId = myProfile.passengerId; // this is what we need
 
      // STEP 2: Fetch schedules count
      const schedulesResponse = await getAllRouteSchedules();
      const schedules = schedulesResponse.data.data; // array of schedules
      const scheduleCount = schedules.length;
 
      // STEP 3: Fetch this passenger's reports
      const reportsResponse = await getMyReports(passengerId);
      const reports = reportsResponse.data.data; // array of my reports
      const reportCount = reports.length;
 
      // STEP 4: Count how many reports are still pending
      const pendingReports = reports.filter(
        (r) => r.status === "SUBMITTED" || r.status === "PENDING_VERIFICATION"
      );
      const pendingCount = pendingReports.length;
 
      // STEP 5: Save all counts to state so the UI updates
      setStats({
        schedules: scheduleCount,
        reports: reportCount,
        pending: pendingCount,
      });
 
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      // This runs whether it succeeded or failed — always stop loading
      setLoading(false);
    }
  };
 
  const handleLogout = () => {
    logout();
    window.location.href = "/login";
  };
 
  if (loading) return <div>Loading...</div>;
 if (!user) return null;
  return (
    <div className="app-shell">
      <Sidebar
        navItems={PASSENGER_NAV}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />
      <div className="app-main">
        <Navbar />
 
        <div className="app-content">
 
          {/* Welcome banner */}
          <div className="passenger-welcome-banner">
            <div>
              <div className="passenger-welcome-title">Welcome back, {user.name} 👋</div>
              <div className="passenger-welcome-sub">Browse routes and schedules, or file a report about your journey.</div>
            </div>
            <button className="passenger-file-report-btn" onClick={() => navigate("/passenger/reports")}>
              + File a Report
            </button>
          </div>
 
          {/* Stat cards */}
          <div className="stat-grid">
            <StatCard icon="🕐" label="Route Schedules" value={stats.schedules} color="#0891b2" sub="View timings" onClick={() => navigate("/passenger/routes")} />
            <StatCard icon="📋" label="My Reports" value={stats.reports} color="#7c3aed" sub="All submissions" onClick={() => navigate("/passenger/reports")} />
            <StatCard icon="⏳" label="Pending Review" value={stats.pending} color="#f0a500"
              sub={stats.pending > 0 ? "Awaiting response" : "All resolved"}
              subClass={stats.pending > 0 ? "overdue" : "ok"}
              onClick={() => navigate("/passenger/reports")} />
          </div>
        </div>
      </div>
    </div>
  );
};
 
export default PassengerDashboard;