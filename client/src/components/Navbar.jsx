import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import "./Navbar.css";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const closeMenu = () => setOpen(false);

  return (
    <header className="navbar-shell">
      <nav className="navbar">
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <span className="logo-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="12" width="4" height="9" rx="1.5" fill="#38bdf8" />
              <rect x="10" y="7" width="4" height="14" rx="1.5" fill="#818cf8" />
              <rect x="17" y="3" width="4" height="18" rx="1.5" fill="#34d399" />
            </svg>
          </span>
          <span className="logo-text">
            Insight<span className="logo-accent">Board</span>
          </span>
        </Link>

        <div className={`navbar-links ${open ? "open" : ""}`}>
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/dashboard" onClick={closeMenu}>
            Dashboard
          </NavLink>
          <NavLink to="/services" onClick={closeMenu}>
            Services
          </NavLink>
          <NavLink to="/about" onClick={closeMenu}>
            About
          </NavLink>

          <div className="navbar-auth-group">
            {user ? (
              <>
                <span className="user-pill" title={`Signed in as ${user.username}`}>
                  <span className="user-avatar">{user.username[0]?.toUpperCase()}</span>
                  <span className="user-name">{user.username}</span>
                </span>
                <button type="button" className="nav-btn nav-btn-ghost" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="nav-btn nav-btn-ghost" onClick={closeMenu}>
                  Login
                </NavLink>
                <NavLink to="/signup" className="nav-btn nav-btn-primary" onClick={closeMenu}>
                  Sign Up
                </NavLink>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className={`hamburger ${open ? "is-active" : ""}`}
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
        >
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
        </button>
      </nav>
    </header>
  );
};

export default Navbar;
