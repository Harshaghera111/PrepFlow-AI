// Brand — shared logo mark and wordmark
import React from "react";
import { Link } from "react-router-dom";

export function LogoMark({ size = 34 }) {
  return (
    <span
      className="brand-mark"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.66)} height={Math.round(size * 0.66)} viewBox="0 0 24 24" fill="none">
        <path
          d="M7 19V5h6.2a4.6 4.6 0 0 1 0 9.2H10.4"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M15.2 19l2.6-5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Brand({ to = "/", nameOnly = false, size = 34 }) {
  const content = (
    <>
      <LogoMark size={size} />
      {!nameOnly && (
        <span className="brand-name">
          PrepFlow <span className="brand-accent">AI</span>
        </span>
      )}
    </>
  );

  if (!to) return <span className="brand">{content}</span>;
  return (
    <Link to={to} className="brand" aria-label="PrepFlow AI home">
      {content}
    </Link>
  );
}
