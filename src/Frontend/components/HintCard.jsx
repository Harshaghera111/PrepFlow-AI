// HintCard — Revealed hint panel with a yellow accent
import React from "react";
import Icon from "./Icon";

function HintCard({ hint }) {
  return (
    <section className="hint-card fade-in" aria-label="Hint">
      <div className="hint-icon">
        <Icon name="lightbulb" size={18} />
      </div>
      <div className="hint-body">
        <div className="hint-head">
          <span className="hint-title">Hint</span>
          <span className="badge badge-yellow">Revealed</span>
        </div>
        <p className="hint-text">{hint}</p>
      </div>
    </section>
  );
}

export default HintCard;
