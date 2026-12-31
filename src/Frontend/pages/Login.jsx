// Login — focused auth screen with a student-oriented branding panel
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../../Backend/services/firebase";
import { Brand } from "../components/Brand";
import Icon from "../components/Icon";

const FEATURES = [
  { icon: "target", text: "A focused daily coding question by topic or company" },
  { icon: "terminal", text: "Write, run and check code in five languages" },
  { icon: "message", text: "AI feedback on your code or plain-English approach" },
  { icon: "chart", text: "A streak calendar so your progress is visible" },
  { icon: "newspaper", text: "Short tech headlines to stay current while you study" },
];

const FRIENDLY_ERRORS = {
  "auth/user-not-found": "No account with this email.",
  "auth/wrong-password": "Incorrect password.",
  "auth/email-already-in-use": "Email already registered. Try signing in instead.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/invalid-credential": "Invalid email or password.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/operation-not-allowed": "This sign-in method isn't enabled yet.",
  "auth/popup-closed-by-user": "Sign-in popup was closed. Try again.",
  "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and retry.",
  "auth/account-exists-with-different-credential": "An account already exists with this email using another sign-in method.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
};

function Login({ setDemoMode, theme = "dark", onToggleTheme }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const friendlyError = (code) => FRIENDLY_ERRORS[code] || "Something went wrong. Please try again.";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (isSignUp) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your email address first, then click “Forgot password?”.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo("Password reset email sent. Check your inbox.");
    } catch (err) {
      setError(friendlyError(err.code));
    }
  };

  const toggleMode = () => {
    setIsSignUp((v) => !v);
    setError("");
    setInfo("");
  };

  return (
    <div className="auth-page">
      {/* Branding panel */}
      <aside className="auth-aside">
        <div className="auth-aside-top">
          <Brand to="/" size={36} />
          <span className="badge badge-green">Free for students</span>
        </div>

        <div>
          <span className="eyebrow">
            <Icon name="sparkles" size={13} />
            Your daily interview prep
          </span>
          <h1 className="auth-aside-title">
            Prepare with purpose.
            <br />
            <span className="hero-highlight">Not random practice.</span>
          </h1>
          <p className="auth-aside-lead">
            PrepFlow AI keeps your preparation simple: one clear problem a day, feedback that helps you improve, and a
            streak that keeps you consistent.
          </p>

          <div className="auth-feature-list">
            {FEATURES.map((feature) => (
              <div key={feature.text} className="auth-feature">
                <span className="icon-tile orange auth-feature-icon" style={{ width: 32, height: 32, borderRadius: 9 }}>
                  <Icon name={feature.icon} size={15} />
                </span>
                <span className="auth-feature-text">{feature.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-note">
          <Icon name="shield" size={16} />
          <span>
            <strong>Private by default.</strong> Your streak, solved history and bookmarks are saved securely to your
            account.
          </span>
        </div>
      </aside>

      {/* Form panel */}
      <main className="auth-main">
        {onToggleTheme && (
          <button
            type="button"
            className="btn-icon auth-theme-btn"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
          </button>
        )}

        <div className="auth-panel">
          <div className="auth-mobile-brand">
            <Brand to="/" size={36} />
          </div>

          <h2 className="auth-title">{isSignUp ? "Create your free account" : "Welcome back"}</h2>
          <p className="auth-subtitle">
            {isSignUp
              ? "Start tracking your daily coding practice and build a streak that lasts."
              : "Sign in to continue your daily practice and keep your progress in sync."}
          </p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="login-email" className="field-label">
                Email address
              </label>
              <div className="input-wrap">
                <Icon name="mail" size={16} className="input-icon" />
                <input
                  id="login-email"
                  className="auth-input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <label htmlFor="login-password" className="field-label" style={{ marginBottom: 0 }}>
                  Password
                </label>
                {!isSignUp && (
                  <button type="button" onClick={handleForgotPassword} className="link-btn link-muted">
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="input-wrap">
                <Icon name="lock" size={16} className="input-icon" />
                <input
                  id="login-password"
                  className="auth-input"
                  type={showPassword ? "text" : "password"}
                  placeholder={isSignUp ? "At least 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={16} />
                </button>
              </div>
              {isSignUp && <p className="field-hint">Use at least 6 characters.</p>}
            </div>

            {error && (
              <div role="alert" className="alert alert-error">
                <Icon name="alert" size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div role="status" className="alert alert-success">
                <Icon name="checkCircle" size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{info}</span>
              </div>
            )}

            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={loading} style={{ marginTop: 2 }}>
              {loading ? (
                <Icon name="refresh" size={16} className="spin-anim" />
              ) : (
                <Icon name="arrowRight" size={16} />
              )}
              {loading ? (isSignUp ? "Creating account…" : "Signing in…") : isSignUp ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            {isSignUp ? "Already have an account?" : "New to PrepFlow AI?"}{" "}
            <button type="button" onClick={toggleMode} className="link-btn">
              {isSignUp ? "Sign in" : "Create a free account"}
            </button>
          </p>

          <div className="auth-divider">or</div>

          <button type="button" onClick={() => setDemoMode(true)} className="auth-demo-btn">
            <Icon name="play" size={15} />
            Try demo — no account needed
          </button>

          <p className="auth-legal">
            By continuing you agree to our <Link to="/terms">Terms of Service</Link> and{" "}
            <Link to="/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </main>
    </div>
  );
}

export default Login;
