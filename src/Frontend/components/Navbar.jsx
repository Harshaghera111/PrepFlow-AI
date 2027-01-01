// Navbar — sticky top bar with brand, section links, streak, theme and account controls
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { AnimatePresence, motion } from "framer-motion";
import { auth } from "../../Backend/services/firebase";
import { Brand } from "./Brand";
import Icon from "./Icon";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/progress", label: "Progress", icon: "chart" },
  { to: "/pulse", label: "Pulse", icon: "listChecks" },
];

export default function Navbar({ user, streak = 0, demoMode = false, theme = "dark", onExitDemo, onToggleTheme }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await signOut(auth);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExitDemo = () => {
    setMenuOpen(false);
    onExitDemo?.();
  };

  const initial = (user?.displayName?.charAt(0) || user?.email?.charAt(0) || "U").toUpperCase();
  const accountLabel = demoMode ? "Demo mode" : user?.email || "Account";

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <Brand to="/" />
            <nav className="nav-links nav-dock" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => (
                <NavItem key={item.to} {...item} />
              ))}
            </nav>
          </div>

          <div className="nav-actions">
            <div className={`streak-chip nav-hide-mobile${streak > 0 ? " active" : ""}`} title="Daily practice streak">
              <Icon name="flame" size={15} />
              <strong>{streak}</strong>
              <span>day streak</span>
            </div>

            <button
              type="button"
              className="btn-icon"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
            </button>

            {demoMode && <span className="demo-chip">Demo</span>}

            {user && !demoMode && (
              <div className="avatar nav-hide-mobile" title={user.email || "Account"}>
                {initial}
              </div>
            )}

            <button
              type="button"
              onClick={demoMode ? handleExitDemo : handleLogout}
              className="btn btn-secondary btn-sm nav-hide-mobile"
            >
              <Icon name="logout" size={14} />
              {demoMode ? "Exit demo" : "Sign out"}
            </button>

            <button
              type="button"
              className="btn-icon nav-hamburger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
            >
              <Icon name={menuOpen ? "x" : "menu"} size={19} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav"
            className="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
          >
            <div className="mobile-menu-inner">
              {NAV_ITEMS.map((item) => (
                <NavItem key={item.to} {...item} onNavigate={() => setMenuOpen(false)} />
              ))}
              <div className="mobile-menu-actions">
                <button
                  type="button"
                  onClick={demoMode ? handleExitDemo : handleLogout}
                  className="btn btn-secondary"
                >
                  <Icon name="logout" size={15} />
                  {demoMode ? "Exit demo" : "Sign out"}
                </button>
              </div>
              <p className="muted" style={{ fontSize: 12, textAlign: "center", marginTop: 4 }}>
                {demoMode ? "Demo mode — progress stays on this device." : accountLabel}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function NavItem({ to, label, icon, onNavigate }) {
  const loc = useLocation();
  const active = loc.pathname === to;
  return (
    <Link
      to={to}
      className={`nav-link${active ? " active" : ""}`}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
    >
      <Icon name={icon} size={16} />
      {label}
    </Link>
  );
}
