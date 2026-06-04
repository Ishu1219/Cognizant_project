import React from "react";
import { Navigate } from "react-router-dom";
import { getToken, getUser } from "../utils/tokenHelper";
import {ROLE_DASHBOARD_MAP} from '../utils/Appconstants';
const ProtectedRoute = ({ children, roles }) => {
  const token = getToken();
  const user  = getUser();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user?.role)) {
   
    return <Navigate to={ROLE_DASHBOARD_MAP[user?.role] || "/login"} replace />;
  }

  return children;
};

export default ProtectedRoute;