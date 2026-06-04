import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import logo from "../../assets/images/SafeTransitLogo.png";
import "../../assets/styles/layout.css";

export const ADMIN_NAV = [
  { icon: "🏠", label: "Dashboard",           path: "/admin/dashboard" },
  { icon: "🚌", label: "Drivers",             path: "/admin/drivers" },
  { icon: "🚗", label: "Vehicles",            path: "/admin/vehicles" },
  { icon: "📡", label: "Dispatchers",         path: "/admin/dispatchers" },
  { icon: "🔧", label: "Fleet Managers",      path: "/admin/fleet-managers" },
  { icon: "📊", label: "Ops Managers",        path: "/admin/operations-managers" },
  { icon: "📋", label: "Compliance Officers", path: "/admin/compliance-officers" },
  { icon: "🧍", label: "Passengers",          path: "/admin/passengers" },
  { icon: "🧾", label: "Passenger Reports",   path: "/admin/passenger-reports" },
  { icon: "🗺️", label: "Routes",              path: "/admin/routes" },
  { icon: "🕐", label: "Route Schedules",     path: "/admin/route-schedules" },
  { icon: "📌", label: "Assignments",         path: "/admin/driver-assignments" },
  { icon: "🔍", label: "Inspections",         path: "/admin/inspection-records" },
  { icon: "📈", label: "KPIs",                path: "/admin/kpis" },
  { icon: "🛠️", label: "Maint. Plans",        path: "/admin/maintenance-plans" },
  { icon: "📝", label: "Maint. Records",      path: "/admin/maintenance-records" },
  { icon: "📜", label: "Logs",                path: "/admin/audit-logs" },
  { icon: "🚦", label: "Trip Logs",           path: "/admin/trip-logs" },
];

export const FLEET_NAV = [
  { icon: "🏠", label: "Dashboard",      path: "/fleet/dashboard"           },
  { icon: "🚗", label: "Vehicles",       path: "/fleet/vehicles"            },
  { icon: "🛠️", label: "Maint. Plans",   path: "/fleet/maintenance-plans"   },
  { icon: "📝", label: "Maint. Records", path: "/fleet/maintenance-records" },
];

export const DRIVER_NAV = [
  { icon: "🏠", label: "Dashboard",       path: "/driver/dashboard"   },
  { icon: "📌", label: "My Assignments",  path: "/driver/assignments" },
  { icon: "🕐", label: "Route Schedules", path: "/driver/schedules"   },
  { icon: "🚦", label: "Trip Logs",       path: "/driver/trip-logs"   },
];

export const DISPATCHER_NAV = [
  { icon: "🏠", label: "Dashboard",       path: "/dispatcher/dashboard"   },
  { icon: "🗺️", label: "Routes",          path: "/dispatcher/routes"      },
  { icon: "🕐", label: "Route Schedules", path: "/dispatcher/schedules"   },
  { icon: "📌", label: "Assignments",     path: "/dispatcher/assignments" },
  { icon: "🚌", label: "Drivers",         path: "/dispatcher/drivers"     },
  { icon: "🚗", label: "Vehicles",        path: "/dispatcher/vehicles"    },
  { icon: "🚦", label: "Trip Logs",       path: "/dispatcher/trip-logs"   },
];

export const OPS_NAV = [
  { icon: "🏠", label: "Dashboard",         path: "/ops/dashboard"           },
  { icon: "📈", label: "KPIs",              path: "/ops/kpis"                },
  { icon: "📌", label: "Assignments",       path: "/ops/assignments"         },
  { icon: "🛠️", label: "Maint. Plans",      path: "/ops/maintenance-plans"   },
  { icon: "📝", label: "Maint. Records",    path: "/ops/maintenance-records" },
  { icon: "🚌", label: "Drivers",           path: "/ops/drivers"             },
  { icon: "🚗", label: "Vehicles",          path: "/ops/vehicles"            },
  { icon: "🕐", label: "Route Schedules",   path: "/ops/route-schedules"     },
  { icon: "🔍", label: "Inspections",       path: "/ops/inspections"         },
  { icon: "🧾", label: "Passenger Reports", path: "/ops/passenger-reports"   },
];

export const COMPLIANCE_NAV = [
  { icon: "🏠", label: "Overview",       path: "/compliance/dashboard", tab: "overview"    },
  { icon: "🔍", label: "Inspections",    path: "/compliance/dashboard", tab: "inspections" },
  { icon: "🚗", label: "Vehicles",       path: "/compliance/dashboard", tab: "vehicles"    },
  { icon: "🛠️", label: "Maint. Plans",   path: "/compliance/dashboard", tab: "maint-plans" },
  { icon: "📝", label: "Maint. Records", path: "/compliance/dashboard", tab: "maint-recs"  },
];

export const PASSENGER_NAV = [
  { icon: "🏠", label: "Dashboard",  path: "/passenger/dashboard" },
  { icon: "🗺️", label: "Routes",     path: "/passenger/routes"    },
  { icon: "🧾", label: "My Reports", path: "/passenger/reports"   },

];

export const NAV = ADMIN_NAV;

export const ROLE_NAV_MAP = {
  ADMINISTRATOR:      ADMIN_NAV,
  FLEET_MANAGER:      FLEET_NAV,
  DRIVER:             DRIVER_NAV,
  DISPATCHER:         DISPATCHER_NAV,
  OPERATIONS_MANAGER: OPS_NAV,
  COMPLIANCE_OFFICER: COMPLIANCE_NAV,
  PASSENGER:          PASSENGER_NAV,
};

const Sidebar = ({ active, collapsed, setCollapsed, navItems, role, onTabChange, activeTab }) => {
  const navigate    = useNavigate();
  const location    = useLocation();
  const items       = navItems || (role ? ROLE_NAV_MAP[role] : null) || ADMIN_NAV;
  const currentPath = location.pathname || active || "";

  const handleClick = (item) => {
    if (item.tab && onTabChange) {
      onTabChange(item.tab); 
    } else {
      navigate(item.path);  
    }
  };

  const isActive = (item) => {
    if (item.tab) return activeTab === item.tab;
    return currentPath === item.path;
  };

  return (
    <div className="sidebar" style={{ width: collapsed ? 64 : 250 }}>

      <div className="sidebar-logo" style={{
        padding:        collapsed ? "1.2rem 0"  : "1.2rem 1rem",
        justifyContent: collapsed ? "center"    : "flex-start",
      }}>
        <img src={logo} alt="SafeTransit logo" className="sidebar-logo-img" />
        {!collapsed && (
          <div>
            <div className="sidebar-logo-name">SafeTransit</div>
            <div className="sidebar-logo-sub">Fleet Management</div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {items.map(item => (
          <div
            key={item.label}
            className={`sidebar-nav-item${isActive(item) ? " active" : ""}`}
            onClick={() => handleClick(item)}
            title={collapsed ? item.label : ""}
            style={{
              padding:        collapsed ? "10px 0"  : "10px 1rem",
              justifyContent: collapsed ? "center"  : "flex-start",
              cursor: "pointer",
            }}
          >
            <span className="sidebar-nav-icon">{item.icon}</span>
            {!collapsed && <span className="sidebar-nav-label">{item.label}</span>}
          </div>
        ))}
      </nav>

      <div className="sidebar-collapse-btn"
        onClick={() => setCollapsed(c => !c)}
        style={{ padding: "12px", justifyContent: collapsed ? "center" : "flex-end" }}
      >
        {collapsed ? "→" : "←"}
      </div>

    </div>
  );
};

export default Sidebar;
