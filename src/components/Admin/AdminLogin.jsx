import React, { useState } from "react";
import { clearToken, issueToken } from "./auth";
import { checkLogin } from "./githubApi";
import ViceScene from "../Vice/ViceScene";
import Character from "../Game/Character";
import ThemeToggle from "../Theme/ThemeToggle";
import { FiEye, FiEyeOff } from "react-icons/fi";
import "./AdminTheme.css";
import "./AdminLogin.css";

function AdminLogin({ onLoginSuccess, onGoHome }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (!password.trim()) {
        setError("Enter your admin password");
        setLoading(false);
        return;
      }

      await issueToken(password);
      await checkLogin();
      onLoginSuccess();
    } catch (err) {
      clearToken();
      setError("Login failed: " + err.message);
      setLoading(false);
    }
  };

  return (
    // The scene looks for #hero to know that it may be shown at full brightness.
    <div className="admin-login-container" id="hero">
      <ViceScene />
      <ThemeToggle className="admin-login-theme" />

      <div className="admin-login-box">
        <div className="admin-login-art cast-stage">
          <Character who="engineer" />
        </div>
        <div className="admin-login-header">
          <p className="admin-login-place">The Safehouse</p>
          <h1 className="admin-login-title">Admin Panel</h1>
        </div>

        <div className="admin-login-body">
          <form onSubmit={handleSubmit}>
            <div className="admin-form-group">
              <label htmlFor="password">Password</label>
              <div className="admin-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter admin password"
                  disabled={loading}
                  autoFocus
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="admin-eye-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff aria-hidden /> : <FiEye aria-hidden />}
                </button>
              </div>
            </div>

            {error && (
              <div className="admin-error-message" key={error} role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="admin-login-btn"
            >
              {loading ? (
                <>
                  <span className="admin-spinner" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <button type="button" className="admin-home-btn" onClick={onGoHome}>
            Back to the portfolio
          </button>
        </div>
      </div>
      <div className="admin-login-road" data-road />
    </div>
  );
}

export default AdminLogin;
