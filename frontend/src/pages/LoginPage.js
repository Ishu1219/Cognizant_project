import React, { useState } from "react";
import { Link} from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loginAPI } from "../api/authService";
import SafeTransitLogo from "../assets/images/SafeTransitLogo.png";
import loginScene from "../assets/images/Login_image.png";
import "../assets/styles/auth.css";
import { ROLE_DASHBOARD_MAP } from "../utils/Appconstants";
import { ROLE_OPTIONS } from "../utils/Appconstants";


export default function LoginPage() {
  const { login } = useAuth();

  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ADMINISTRATOR");
  const [showPass, setShowPass] = useState(false);

  
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  
  const handleSubmit = async () => {
    setError("");

   
    if (!email.trim()) { setError("Email is required"); return; }
    if (!password.trim()) { setError("Password is required"); return; }

    setLoading(true);
    try {
     
      const data = await loginAPI({ email: email.trim(), password });
      const payload = data?.data;

      if (!payload?.token) {
        setError("Login failed. Please check your credentials.");
        return;
      }

      if (payload.role !== role) {
        setError(`Invalid Credentials`);
        return;
      }

      login({
        token: payload.token,
        role: payload.role,
        name: payload.name,
        email: payload.email,
        userId: payload.userId,
      });

     
      window.location.href = ROLE_DASHBOARD_MAP[payload.role] || "/login";

    } catch (e) {
      setError(e.response?.data?.message || "Invalid email or password.");
      localStorage.removeItem("safetransit_token");
      localStorage.removeItem("safetransit_user");
    } finally {
      setLoading(false);
    }
  };

  
  return (
    <div className="auth-page">

      {/*  LEFT PANEL */}
      <div className="auth-left">
        <div className="auth-left-content">

          <img src={SafeTransitLogo} alt="SafeTransit" className="auth-logo-img" />

          <div className="auth-mid">
            <div className="auth-hero">
              <h2>On time.<br /><span>Every time.</span></h2>
              <p>Real-time fleet visibility, route scheduling and incident management for public transport authorities.</p>
            </div>

            <div className="auth-scene-card">
              <img src={loginScene} alt="Transport scene" className="auth-scene-img" />
              <div className="auth-scene-caption">
                <span className="auth-scene-caption-icon">🚌</span>
                <span className="auth-scene-caption-text">Powering smarter transit</span>
                <span className="auth-scene-badge auth-scene-badge--teal">Live</span>
              </div>
            </div>
          </div>

         

        </div>
      </div>


      <div className="auth-right">
        <div className="auth-form-box">

          <div className="auth-tag">Welcome back</div>
          <h1>Sign in to SafeTransit</h1>
          <p className="auth-sub">Select your role and enter your credentials</p>



          {error && (
            <div className="auth-alert auth-alert--error">{error}</div>
          )}


          <div className="auth-field">
            <label>Sign in as</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLE_OPTIONS.map((r) => (
                <option key = {r.value} value = {r.value}>{r.label}</option>
              ))}
            </select>
          </div>

          {/* Email */}
          <div className="auth-field">
            <label>Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value) }}
              placeholder="Enter your email"
              
            />
          </div>

          {/* Password */}
          <div className="auth-field">
            <label>Password</label>
            <div className="auth-pw-wrap">
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder="Enter your password"
               
              />
              <button
                type="button"
                className="auth-pw-toggle"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Login button */}
          <button
            className="auth-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in →"}
          </button>

          <div className="auth-divider">
            <hr /><span>New to SafeTransit?</span><hr />
          </div>

          <p className="auth-footer">
            New passenger?{" "}
            <Link to="/signup">Create a free account</Link>
          </p>

        </div>
      </div>

    </div>
  );
}