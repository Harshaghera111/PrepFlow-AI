// Spinner — animated loading indicator
import React from "react";

function Spinner({ message = "Loading..." }) {
  return (
    <div className="spinner-box" role="status" aria-live="polite">
      <div className="spinner-ring" />
      <p className="spinner-text">{message}</p>
    </div>
  );
}

export default Spinner;
