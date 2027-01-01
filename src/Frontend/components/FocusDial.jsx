// FocusDial — focus timer ring, streak stats and the last-7-days chain
import React from "react";
import Icon from "./Icon";

const TARGET_SECONDS = 15 * 60;
const RING_RADIUS = 50;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function fmt(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function FocusDial({
  elapsed = 0,
  timerOn = false,
  solved = false,
  streak = 0,
  hintsUsed = 0,
  week = [],
  onToggleTimer,
}) {
  const progress = solved ? 1 : Math.min(1, elapsed / TARGET_SECONDS);
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const minutes = Math.floor(elapsed / 60);

  return (
    <section className="card momentum-card" aria-label="Your momentum">
      <div className="momentum-head">
        <div className="block-title">
          <span className="icon-tile orange" style={{ width: 32, height: 32, borderRadius: 9 }}>
            <Icon name="flame" size={16} />
          </span>
          Your momentum
        </div>
        <span className="momentum-tag">15-min focus</span>
      </div>

      <div className="focus-dial-row">
        <div className={`focus-dial${solved ? " solved" : timerOn ? " running" : ""}`}>
          <svg className="focus-ring" viewBox="0 0 120 120" aria-hidden="true">
            <circle className="focus-ring-track" cx="60" cy="60" r={RING_RADIUS} />
            <circle
              className="focus-ring-fill"
              cx="60"
              cy="60"
              r={RING_RADIUS}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="focus-dial-center">
            <span className="focus-time" aria-label={`${minutes} minutes ${elapsed % 60} seconds`}>
              {fmt(elapsed)}
            </span>
            <span className="focus-caption">{solved ? "solved in" : "of 15 min"}</span>
          </div>
          {!solved && onToggleTimer && (
            <button
              type="button"
              className="focus-toggle"
              onClick={onToggleTimer}
              aria-label={timerOn ? "Pause timer" : "Resume timer"}
              title={timerOn ? "Pause timer" : "Resume timer"}
            >
              <Icon name={timerOn ? "pause" : "play"} size={13} />
            </button>
          )}
        </div>

        <div className="focus-stats">
          <div className={`focus-stat${streak > 0 ? " warm" : ""}`}>
            <span className="focus-stat-label">Current streak</span>
            <span className="focus-stat-value">
              {streak}
              <small>{streak === 1 ? "day" : "days"}</small>
            </span>
          </div>
          <div className={`focus-stat${solved ? " good" : ""}`}>
            <span className="focus-stat-label">Today&apos;s problem</span>
            <span className="focus-stat-value sm">
              <span className="focus-stat-dot" aria-hidden="true" />
              {solved ? "Solved" : timerOn ? "In progress" : "Paused"}
            </span>
          </div>
          <div className="focus-stat">
            <span className="focus-stat-label">Hints used today</span>
            <span className="focus-stat-value sm">{hintsUsed}</span>
          </div>
        </div>
      </div>

      {week.length > 0 && (
        <div className="week-chain" aria-label="Practice streak over the last 7 days">
          {week.map((day) => (
            <div
              key={day.key}
              className={`week-day${day.filled ? " filled" : ""}${day.today ? " today" : ""}`}
              title={day.title}
            >
              <span className="week-dot">
                {day.filled && <Icon name="check" size={11} strokeWidth={3} />}
              </span>
              <span className="week-label">{day.label}</span>
            </div>
          ))}
        </div>
      )}

      <p className="momentum-foot">
        <Icon name="info" size={15} />
        {solved
          ? "Nice work today. Come back tomorrow to keep your streak alive."
          : "Mark the problem solved after you check your answer to keep your streak."}
      </p>
    </section>
  );
}
