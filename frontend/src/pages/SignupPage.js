import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../api/axiosConfig";
import SafeTransitLogo from "../assets/images/SafeTransitLogo.png";
import signupscene from "../assets/images/Signup_image.png";
import "../assets/styles/auth.css";
 
export default function SignupPage() {
  const navigate = useNavigate();
 
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [phone,    setPhone]    = useState("");
  const [sex,      setSex]      = useState("");
  const [showPass, setShowPass] = useState(false);
 

  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
 

  const validate = () => {
    if (!name.trim())                               return "Name is required";
    if (name.trim().length < 2)                     return "Name must be at least 2 characters";
    if (!email.trim())                              return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address";
    if (!password)                                  return "Password is required";
    if (password.length < 6)                        return "Password must be at least 6 characters";
    if (!phone.trim())                              return "Phone number is required";
    if (!/^[6-9]\d{9}$/.test(phone))               return "Enter a valid 10-digit phone number";
    return null; // no errors
  };
 
 
  const handleSubmit = async () => {
    setError("");
    setSuccess("");
 
    const err = validate();
    if (err) { setError(err); return; }
 
    setLoading(true);
    try {
      const res = await axiosInstance.post("/passengers/passenger-create", {
        name:     name.trim(),
        email:    email.trim().toLowerCase(),
        password: password,
        phone:    phone.trim(),
        sex:      sex || null,
      });
 
      if (res.data?.status === "success" || res.data?.status === "SUCCESS") {
        setSuccess("Account created! Redirecting to login...");
        setTimeout(() => {
          navigate("/login", { state: { message: "Account created! Please sign in." } });
        }, 2000);
      } else {
        setError(res.data?.message || "Failed to create account. Please try again.");
      }
 
    } catch (e) {
      console.log(e.response.data.message);
      setError(e.response?.data?.message || "Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };
 
 
  return (
    <div className="auth-page">
 
      {/*LEFT PANEL*/}
      <div className="auth-left">
        <div className="auth-left-content">
 
          <img src={SafeTransitLogo} alt="SafeTransit" className="auth-logo-img" />
 
          <div className="auth-mid">
            <div className="auth-hero">
              <h2>Your journey<br /><span>starts here.</span></h2>
              <p>Register as a passenger to track routes, submit incident reports, and stay connected with your transport network.</p>
            </div>
 
            <div className="auth-scene-card">
              <img src={signupscene} alt="Bus stop scene" className="auth-scene-img" />
              <div className="auth-scene-caption">
                <span className="auth-scene-caption-icon">🧍</span>
                <span className="auth-scene-caption-text">Join thousands of passengers</span>
                <span className="auth-scene-badge auth-scene-badge--gold">Free</span>
              </div>
            </div>
          </div>
 
          
 
        </div>
      </div>
 
      {/*RIGHT PANEL*/}
      <div className="auth-right">
        <div className="auth-form-box">
 
          <div className="auth-tag">Join SafeTransit</div>
          <h1>Create your account</h1>
          <p className="auth-sub">Register to access passenger services</p>
 
         
          {error   && <div className="auth-alert auth-alert--error">{error}</div>}
          {success && <div className="auth-alert auth-alert--success">{success}</div>}
 
          {/* Full Name */}
          <div className="auth-field">
            <label>Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              
            />
          </div>
 
          {/* Email and Phone */}
          <div className="auth-row">
            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
               
              />
            </div>
            <div className="auth-field">
              <label>Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter 10-digit number"
                autoComplete="off"
              />
            </div>
          </div>
 
          {/* Gender and Password*/}
          <div className="auth-row">
            <div className="auth-field">
              <label>Gender</label>
              <select value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">Select</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="auth-field">
              <label>Password</label>
              <div className="auth-pw-wrap">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  autoComplete="off"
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
          </div>
 
          {/* Submit button */}
          <button
            className="auth-btn"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create account →"}
          </button>
 
          <div className="auth-divider">
            <hr /><span>Already registered?</span><hr />
          </div>
 
          <p className="auth-footer">
            <Link to="/login">Sign in to your account</Link>
          </p>
 
        </div>
      </div>
 
    </div>
  );
}   