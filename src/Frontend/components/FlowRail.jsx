// FlowRail — today's 3-step practice flow with a progress line
import React from "react";
import Icon from "./Icon";

const STATE_WEIGHT = { done: 1, active: 0.5 };

export default function FlowRail({ steps = [] }) {
  const sum = steps.reduce((acc, step) => acc + (STATE_WEIGHT[step.state] || 0), 0);
  const doneCount = steps.filter((step) => step.state === "done").length;
  // The connector runs from the first node to the last, so the first step
  // being done only lights up the line once step 2 begins.
  const fill = steps.length > 1 ? Math.max(0, Math.min(1, (sum - 1) / (steps.length - 1))) : 0;

  return (
    <section className="flow-rail" aria-label="Today's plan">
      <div className="flow-rail-head">
        <span className="flow-rail-title">
          <Icon name="target" size={15} />
          Today&apos;s plan
        </span>
        <span className="flow-rail-count">
          {doneCount}/{steps.length} done
        </span>
      </div>

      <div className="flow-rail-body">
        <div className="flow-rail-track" aria-hidden="true">
          <span className="flow-rail-fill" style={{ width: `${fill * 100}%` }} />
        </div>
        <ol className="flow-rail-steps">
          {steps.map((step, index) => {
            const state = step.state || "";
            return (
              <li key={step.label} className={`flow-node${state ? ` ${state}` : ""}`}>
                <span className="flow-node-dot">
                  {state === "done" ? <Icon name="check" size={14} strokeWidth={2.8} /> : index + 1}
                </span>
                <span className="flow-node-label">{step.label}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
