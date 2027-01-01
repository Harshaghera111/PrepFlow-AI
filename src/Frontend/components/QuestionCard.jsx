// QuestionCard — Today's coding problem with difficulty, actions and bookmark
import React from "react";
import Icon from "./Icon";

const DIFF_MAP = { Easy: "diff-easy", Medium: "diff-medium", Hard: "diff-hard" };

function QuestionCard({
  question,
  difficulty,
  topic,
  solved,
  showHint,
  bookmarkId,
  isDemoMode,
  loading,
  onSolved,
  onHint,
  onBookmark,
  onNewQuestion,
}) {
  const hasTopic = topic && topic !== "Any" && topic !== "General";
  const estMinutes = difficulty === "Easy" ? 10 : difficulty === "Hard" ? 25 : 15;

  return (
    <section className="card question-card fade-in" aria-label="Today's problem">
      <div className="question-tab-row">
        <span className="question-tab">
          <Icon name="flag" size={12} />
          Daily challenge
        </span>
        <span className="question-tab-meta">
          ~{estMinutes} min · {hasTopic ? topic : "mixed practice"}
        </span>
      </div>

      <div className="question-head">
        <div className="question-head-left">
          <div className="question-title-row">
            <span className="icon-tile orange" style={{ width: 34, height: 34, borderRadius: 10 }}>
              <Icon name="code" size={17} />
            </span>
            <h2 className="question-title">Today&apos;s problem</h2>
          </div>
          <div className="question-badges">
            <span className={DIFF_MAP[difficulty] || "diff-medium"}>{difficulty}</span>
            {hasTopic && (
              <span className="badge">
                <Icon name="layers" size={12} />
                {topic}
              </span>
            )}
            {solved && (
              <span className="badge badge-green">
                <Icon name="check" size={12} strokeWidth={2.4} />
                Solved
              </span>
            )}
          </div>
        </div>

        <div className="question-head-actions">
          {!isDemoMode && (
            <button
              type="button"
              className={`btn-icon${bookmarkId ? " active" : ""}`}
              onClick={onBookmark}
              aria-label={bookmarkId ? "Remove bookmark" : "Bookmark this question"}
              title={bookmarkId ? "Remove bookmark" : "Bookmark this question"}
              style={bookmarkId ? { color: "var(--yellow)", borderColor: "var(--yellow-border)", background: "var(--yellow-muted)" } : undefined}
            >
              <Icon name="bookmark" size={17} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onNewQuestion}
            disabled={loading}
          >
            <Icon name="refresh" size={14} className={loading ? "spin-anim" : ""} />
            {loading ? "Refreshing…" : "New question"}
          </button>
        </div>
      </div>

      <div className="problem-box">
        <div className="problem-label">
          <Icon name="flag" size={12} />
          Problem statement
        </div>
        <p className="problem-text">{question}</p>
      </div>

      <div className="question-actions">
        <button
          type="button"
          className={`btn ${solved ? "btn-success" : "btn-primary"}`}
          onClick={onSolved}
        >
          <Icon name={solved ? "checkCircle" : "check"} size={16} strokeWidth={2.2} />
          {solved ? "Solved — click to undo" : "Mark as solved"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onHint}>
          <Icon name="lightbulb" size={16} />
          {showHint ? "Hide hint" : "Show hint"}
        </button>
        <span className="question-action-note">
          {solved
            ? "Great work — come back tomorrow to keep your streak going."
            : "Solved it? Mark it done to keep your daily streak."}
        </span>
      </div>
    </section>
  );
}

export default QuestionCard;
