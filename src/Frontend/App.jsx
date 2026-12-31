// App.jsx — Root component with routing and global theme management
import React, { useState, useEffect, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../Backend/services/firebase";
import Navbar from "./components/Navbar";
import Spinner from "./components/Spinner";
import { AnimatePresence, motion } from "framer-motion";

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const DashboardPremium = lazy(() => import("./pages/DashboardPremium"));
const ProgressPage = lazy(() => import("./pages/ProgressPage"));
const PulsePage = lazy(() => import("./features/pulse/PulsePage"));
const LegalPage = lazy(() => import("./pages/LegalPage"));

const DEMO_STORAGE_KEY = "pf_demo_mode";

function readDemoMode() {
  try {
    return localStorage.getItem(DEMO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function FullPageLoader({ message }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "var(--bg)" }}>
      <Spinner message={message} />
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(readDemoMode);
  const [streak, setStreak] = useState(0);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("pf_theme") || "dark";
    } catch {
      return "dark";
    }
  });

  // Apply theme to <html> element whenever it changes
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("pf_theme", theme);
    } catch {
      // storage unavailable — ignore
    }
  }, [theme]);

  // Persist demo mode so a refresh doesn't kick the user back to the landing page
  useEffect(() => {
    try {
      if (demoMode) localStorage.setItem(DEMO_STORAGE_KEY, "1");
      else localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // storage unavailable — ignore
    }
  }, [demoMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) setDemoMode(false);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  if (authLoading) {
    return <FullPageLoader message="Loading PrepFlow AI..." />;
  }

  const isLoggedIn = Boolean(user || demoMode);

  return (
    <BrowserRouter>
      <AppRoutes
        isLoggedIn={isLoggedIn}
        user={user}
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartDemo={() => setDemoMode(true)}
        setDemoMode={setDemoMode}
        onStreakChange={setStreak}
      >
        {isLoggedIn && (
          <Navbar
            user={user}
            streak={streak}
            demoMode={demoMode}
            theme={theme}
            onExitDemo={() => setDemoMode(false)}
            onToggleTheme={toggleTheme}
          />
        )}
      </AppRoutes>
    </BrowserRouter>
  );
}

export default App;

function AppRoutes({
  isLoggedIn,
  user,
  theme,
  onToggleTheme,
  onStartDemo,
  setDemoMode,
  onStreakChange,
  children,
}) {
  const location = useLocation();

  return (
    <div>
      {children}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${location.pathname}-${isLoggedIn ? "in" : "out"}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          <Suspense fallback={<FullPageLoader message="Loading..." />}>
            <Routes location={location}>
              {!isLoggedIn ? (
                <>
                  <Route
                    path="/"
                    element={
                      <Landing
                        theme={theme}
                        onToggleTheme={onToggleTheme}
                        onStartDemo={onStartDemo}
                      />
                    }
                  />
                  <Route
                    path="/login"
                    element={
                      <Login
                        setDemoMode={setDemoMode}
                        theme={theme}
                        onToggleTheme={onToggleTheme}
                      />
                    }
                  />
                  <Route path="/privacy" element={<LegalPage type="privacy" />} />
                  <Route path="/terms" element={<LegalPage type="terms" />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </>
              ) : (
                <>
                  <Route
                    path="/"
                    element={
                      <DashboardPremium
                        user={user}
                        onStreakChange={onStreakChange}
                        onExitDemo={() => setDemoMode(false)}
                      />
                    }
                  />
                  <Route
                    path="/progress"
                    element={<ProgressPage user={user} demoMode={!user} onExitDemo={() => setDemoMode(false)} />}
                  />
                  <Route path="/pulse" element={<PulsePage user={user} />} />
                  <Route path="/privacy" element={<LegalPage type="privacy" />} />
                  <Route path="/terms" element={<LegalPage type="terms" />} />
                  <Route path="/login" element={<Navigate to="/" replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </>
              )}
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
