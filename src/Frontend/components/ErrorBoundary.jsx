import React from "react";

// Catches unexpected render errors so users see a friendly recovery screen
// instead of a blank page.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("PrepFlow crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "var(--bg)",
            color: "var(--text-1)",
            textAlign: "center",
          }}
        >
          <div className="card" style={{ maxWidth: 420, padding: 32 }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>😵</div>
            <h1 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Something went wrong</h1>
            <p style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, marginBottom: 18 }}>
              An unexpected error occurred. Reloading the page usually fixes it.
            </p>
            <button className="btn btn-orange" onClick={() => window.location.reload()}>
              Reload PrepFlow
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
