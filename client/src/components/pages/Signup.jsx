import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import { getApiErrorMessage, signupUser } from "../../api/client";
import "./Auth.css";

const Signup = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const res = await signupUser({ username, password });
      setSuccess(res.message || "Account created! Redirecting to login...");
      setTimeout(() => navigate("/login"), 900);
    } catch (err) {
      setError(getApiErrorMessage(err, "Signup failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Navbar />
      <main className="auth-container">
        <form className="auth-form" onSubmit={handleSignup}>
          <span className="auth-badge">Get started</span>
          <h2 className="auth-title">Create your account</h2>
          <p className="auth-subtitle">Start turning spreadsheets into interactive dashboards.</p>

          {error && <div className="auth-feedback is-error">{error}</div>}
          {success && <div className="auth-feedback is-success">{success}</div>}

          <label className="auth-field">
            <span>Username</span>
            <input
              type="text"
              placeholder="Minimum 3 characters"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>

          <label className="auth-field">
            <span>Password</span>
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 4 characters"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="toggle-pw-btn"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? "Creating account..." : "Sign Up"}
          </button>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </main>
    </div>
  );
};

export default Signup;
