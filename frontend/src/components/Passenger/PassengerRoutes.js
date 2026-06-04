// src/components/Passenger/PassengerRoutes.js
 
// React imports — useEffect to fetch on load, useState to store data
import React, { useEffect, useState } from "react";
 
// Service functions — these call the backend API
import { getAllRoutes, getAllRouteSchedules } from "../../services/passengerServices";
 
// Layout components — Sidebar on the left, Navbar on top
import Sidebar,{PASSENGER_NAV} from "../Common/Sidebar";
import Navbar from "../Common/Navbar";
 
// CSS styles
import "../../assets/styles/layout.css";
import "../../assets/styles/passengerDashboard.css";
 
// ── ScheduleBadge — shows the schedule status as a colored label ──
// It receives a status string like "ACTIVE" or "CANCELLED"
// and maps it to the correct CSS class for coloring
const ScheduleBadge = ({ status }) => {
  const classMap = {
    ACTIVE:      "badge badge-active",
    SCHEDULED:   "badge badge-assigned",
    PLANNED:     "badge badge-assigned",
    IN_PROGRESS: "badge badge-schedule-inprogress",
    COMPLETED:   "badge badge-schedule-completed",
    CANCELLED:   "badge badge-schedule-cancelled",
    INACTIVE:    "badge badge-inactive",
  };
  // If status not found in classMap, use default badge style
  // status.replace(/_/g, " ") converts "IN_PROGRESS" → "IN PROGRESS"
  return (
    <span className={classMap[status] || "badge badge-inactive"}>
      {status ? status.replace(/_/g, " ") : "—"}
    </span>
  );
};
 
// ── StopsList — displays all stops of a route as small pill badges ──
// Receives an array of stop names like ["Stop A", "Stop B", "Stop C"]
const StopsList = ({ stops }) => {
  // If no stops, just show a dash
  if (!stops || stops.length === 0) return <span>—</span>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
      {stops.map((stop, i) => (
        // Each stop shown as a numbered pill — "1. Stop A", "2. Stop B" etc.
        <span key={i} style={{ background: "#f0fdfb", border: "1px solid #99f6e4", borderRadius: "6px", padding: "2px 8px", fontSize: "12px", color: "#134e4a" }}>
          {i + 1}. {stop}
        </span>
      ))}
    </div>
  );
};
 
// ── Main Page Component ───────────────────────────────────────────
const PassengerRoutes = () => {
 
  // collapsed — controls whether the sidebar is open or collapsed
  // rows      — the merged list of route + schedule data shown in the table
  // loading   — true while data is being fetched, false after
  // search    — the text typed in the search box
  // toast     — shows a temporary success/error message at the top
  const [collapsed, setCollapsed] = useState(false);
  const [rows,      setRows]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [toast,     setToast]     = useState(null);
 
  // showToast — displays a message for 3 seconds then hides it
  const showToast = (msg, type = "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
 
  // useEffect with [] — runs once when the page first loads
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // STEP 1: Fetch all routes and all schedules from the backend
        const routesResponse    = await getAllRoutes();
        const schedulesResponse = await getAllRouteSchedules();
 
        const allRoutes    = routesResponse.data;        // array of route objects
        const allSchedules = schedulesResponse.data.data; // array of schedule objects
 
        // STEP 2: Build a lookup map — { routeId: routeObject }
        // This lets us find a route by its ID in O(1) instead of looping every time
        const routeMap = {};
        allRoutes.forEach((route) => {
          routeMap[route.routeId] = route;
        });
 
        // STEP 3: Merge each schedule with its matching route into one flat row
        // We filter out schedules whose routeId doesn't exist in the route table
        const mergedRows = allSchedules
          .filter((schedule) => routeMap[schedule.routeId])
          .map((schedule) => {
            const route = routeMap[schedule.routeId];
            const stops = route.routeStops || [];
            return {
              scheduleId:       schedule.scheduleId,
              routeId:          route.routeId,
              routeName:        route.routeName,
              firstStop:        stops[0]                 || "—", // first element of stops array
              lastStop:         stops[stops.length - 1]  || "—", // last element of stops array
              allStops:         stops,
              distanceKm:       route.distanceKm,
              scheduleDate:     schedule.scheduleDate,
              startTime:        schedule.startTime,
              endTime:          schedule.endTime,
              vehicleRegNumber: schedule.vehicleRegNumber,
              status:           schedule.status,
            };
          });
 
        // STEP 4: Save the merged rows to state — this triggers the UI to re-render
        setRows(mergedRows);
      } catch (error) {
        showToast("Failed to load routes");
      } finally {
        // Always stop the loading spinner whether it succeeded or failed
        setLoading(false);
      }
    };
    loadData();
  }, []); // empty array = run once on page load only
 
  // Filter the rows in real time as the user types in the search box
  // Checks if the search text matches route name, stops, vehicle, or route ID
  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.routeName?.toLowerCase().includes(q)        ||
      r.firstStop?.toLowerCase().includes(q)        ||
      r.lastStop?.toLowerCase().includes(q)         ||
      r.vehicleRegNumber?.toLowerCase().includes(q) ||
      String(r.routeId).includes(search)
    );
  });
 
  // ── UI ──────────────────────────────────────────────────────────
  return (
    <div className="app-shell">
      {/* Sidebar on the left */}
      <Sidebar
        navItems={PASSENGER_NAV}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />
 
      <div className="app-main">
        {/* Navbar at the top */}
        <Navbar title="Routes & Schedules" />
 
        <div className="app-content">
 
          {/* Toast — shows error/success message for 3 seconds */}
          {toast && (
            <div className={`toast toast-${toast.type}`}>
              {toast.type === "success" ? "✅" : "❌"} {toast.msg}
            </div>
          )}
 
          {/* Page title and count */}
          <div className="page-header">
            <div>
              <div className="page-title">Routes & Schedules</div>
              <div className="page-subtitle">{filtered.length} scheduled route(s) available</div>
            </div>
          </div>
 
          {/* Search box — filters the table as the user types */}
          <div className="search-bar">
            <input className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by route name, stop or vehicle..." />
          </div>
 
          {/* Table section — shows loading / empty / data based on state */}
          <div className="table-card">
            {loading ? (
              // Show while data is being fetched
              <div className="loading-state">Loading routes...</div>
            ) : filtered.length === 0 ? (
              // Show when no results match the search
              <div className="empty-state">
                <div className="empty-icon">🗺️</div>
                <div className="empty-title">No scheduled routes found</div>
                <div className="empty-sub">{search ? "Try a different search term" : "No routes have been scheduled yet"}</div>
              </div>
            ) : (
              // Show the table when data is available
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Route</th><th>From</th><th>To</th><th>Distance</th><th>All Stops</th><th>Date</th><th>Start</th><th>End</th><th>Vehicle</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {/* One row per schedule — r is each merged row object */}
                    {filtered.map((r) => (
                      <tr key={r.scheduleId}>
                        <td>
                          <div className="cell-primary">{r.routeName || `Route #${r.routeId}`}</div>
                          <div className="cell-secondary">ID #{r.routeId} · Sch #{r.scheduleId}</div>
                        </td>
                        <td>{r.firstStop}</td>
                        <td>{r.lastStop}</td>
                        <td>{r.distanceKm ? `${r.distanceKm} km` : "—"}</td>
                        <td><StopsList stops={r.allStops} /></td>
                        <td>{r.scheduleDate || "—"}</td>
                        <td>{r.startTime || "—"}</td>
                        <td>{r.endTime || "—"}</td>
                        <td>{r.vehicleRegNumber || "—"}</td>
                        <td><ScheduleBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
 
          {/* Result count — only shown after loading is done and results exist */}
          {!loading && filtered.length > 0 && (
            <div className="result-count">Showing {filtered.length} schedule(s)</div>
          )}
 
        </div>
      </div>
    </div>
  );
};
 
export default PassengerRoutes;
 