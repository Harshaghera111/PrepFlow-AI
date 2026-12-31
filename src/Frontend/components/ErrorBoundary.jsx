import React from "react";
import Icon from "./Icon";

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
        <div className="error-page">
          <div className="card error-card">
            <span className="icon-tile red error-icon">
              <Icon name="alert" size={22} />
            </span>
            <h1 className="error-title">Something went wrong</h1>
            <p className="error-text">
              An unexpected error occurred. Reloading the page usually fixes it.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              <Icon name="refresh" size={15} />
              Reload PrepFlow
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
