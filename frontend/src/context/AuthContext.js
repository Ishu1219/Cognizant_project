import React, { createContext, useState, useContext } from "react";
import { saveToken, saveUser, clearAuth, getToken, getUser } from "../utils/tokenHelper";
import { ROLE_DASHBOARD_MAP } from "../utils/Appconstants";

const AuthContext = createContext(null); //new context obj

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => getToken());  // ← run only once
  const [user,  setUser]  = useState(() => getUser());   // ← lazy init

  const login = (loginResponse) => {
    const { token, role, email, name, userId } = loginResponse;
    saveToken(token);// local storage
    saveUser({ role, email, name, userId });
    setToken(token);///react state
    setUser({ role, email, name, userId });
  };

  const logout = () => {
    clearAuth();
    setToken(null);
    setUser(null);
  };

  const getDashboardPath = () => {
    if (!user?.role) return "/login";
    return ROLE_DASHBOARD_MAP[user.role] || "/login";
  };
//rest_parameter
  const hasRole = (...roles) => roles.includes(user?.role);

  return (
    <AuthContext.Provider value={{ token, user, login, logout, getDashboardPath, hasRole }}> {/* wrapper component */}
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => { //custom_hook
  const ctx = useContext(AuthContext);// reads the nearest AuthContext.Provider's value
  return ctx;
};