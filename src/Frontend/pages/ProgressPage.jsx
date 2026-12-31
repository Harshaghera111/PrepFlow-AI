// ProgressPage — streak calendar, topic breakdown, recent activity and bookmarks
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAllDays, getBookmarks, removeBookmark } from "../../Backend/services/db";
import { getLocalDateKey, parseDateKey, addDays } from "../../Backend/services/dateUtils";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";

const DIFF_MAP = { Easy: "diff-easy", Medium: "diff-medium", Hard: "diff-hard" };

function computeCurrentStreak(solvedDates) {
  const set = new Set(solvedDates);
  const today = new Date();
  let cursor = today;
  if (!set.has(getLocalDateKey(cursor))) {
    cursor = addDays(today, -1);
    if (!set.has(getLocalDateKey(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function computeBestStreak(solvedDates) {
  const sorted = [...new Set(solvedDates)].sort();
  let best = 0;
  let cur = 0;
  let prev = null;
  for (const dt of sorted) {
    if (prev) {
      const diff = Math.round((parseDateKey(dt) - parseDateKey(prev)) / 86400000);
      cur = diff === 1 ? cur + 1 : 1;
    } else {
      cur = 1;
    }
    best = Math.max(best, cur);
    prev = dt;
  }
  return best;
}

function ProgressPage({ user, demoMode = false, onExitDemo }) {
  const navigate = useNavigate();
  const [days, setDays] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const userId = user?.uid;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      const [d, b] = await Promise.all([getAllDays(userId), getBookmarks(userId)]);
      if (!active) return;
      setDays(d);
      setBookmarks(b);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  if (demoMode || !userId) {
    const handleSignIn = () => {
      onExitDemo?.();
      navigate("/login");
    };

    return (
      <main className="page-shell">
        <div className="container locked-wrap">
          <div className="card locked-card fade-in">
            <div className="locked-icon">
              <Icon name="chart" size={25} />
            </div>
            <h1 className="locked-title">Sign in to see your progress</h1>
            <p className="locked-text">
              You&apos;re in demo mode, so your results stay on this device. With a free account, PrepFlow saves your
              streak, solved history and bookmarks across devices.
            </p>
            <div className="locked-list">
              {[
                "Daily streak and best streak",
                "Practice calendar and topic breakdown",
                "Bookmarked questions to revisit",
              ].map((item) => (
                <div key={item} className="locked-list-item">
                  <Icon name="checkCircle" size={16} />
                  {item}
                </div>
              ))}
            </div>
            <button type="button" onClick={handleSignIn} className="btn btn-primary btn-lg btn-block">
              <Icon name="arrowRight" size={17} />
              Sign in or create an account
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="page-shell">
        <div className="container" style={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Spinner message="Loading your progress…" />
        </div>
      </main>
    );
  }

  const solved = days.filter((d) => d.solved);
  const solvedDates = solved.map((d) => d.date);
  const total = solved.length;
  const cur = computeCurrentStreak(solvedDates);
  const best = computeBestStreak(solvedDates);
  const currentYear = String(new Date().getFullYear());
  const solvedThisYear = solvedDates.filter((d) => String(d).startsWith(currentYear)).length;

  const topicMap = {};
  days.forEach((d) => {
    if (d.solved && d.topic) topicMap[d.topic] = (topicMap[d.topic] || 0) + 1;
  });
  const topicList = Object.entries(topicMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxT = Math.max(...topicList.map((e) => e[1]), 1);

  const heatmap = buildHeatmap(days);

  const handleRemove = async (id) => {
    await removeBookmark(userId, id);
    setBookmarks((b) => b.filter((x) => x.id !== id));
  };

  const recentSolved = [...solved].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);

  const stats = [
    { label: "Total solved", value: total, icon: "checkCircle", color: "green" },
    { label: "Current streak", value: `${cur} ${cur === 1 ? "day" : "days"}`, icon: "flame", color: "orange" },
    { label: "Best streak", value: `${best} ${best === 1 ? "day" : "days"}`, icon: "trophy", color: "yellow" },
    { label: "Bookmarks", value: bookmarks.length, icon: "bookmark", color: "blue" },
  ];

  return (
    <main className="page-shell">
      <div className="container fade-in">
        <div className="page-head">
          <div>
            <div className="eyebrow">
              <Icon name="chart" size={13} />
              Your journey
            </div>
            <h1 className="page-title">Your progress</h1>
            <p className="page-subtitle">
              See your consistency, strongest topics and saved questions at a glance.
            </p>
          </div>
          <div className="page-head-actions">
            <Link to="/" className="btn btn-secondary">
              <Icon name="arrowLeft" size={16} />
              Today&apos;s problem
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="progress-stats">
          {stats.map((stat) => (
            <div key={stat.label} className="stat-card">
              <div className="stat-head">
                <span className="stat-label">{stat.label}</span>
                <span className={`icon-tile ${stat.color} stat-icon`}>
                  <Icon name={stat.icon} size={16} />
                </span>
              </div>
              <div className="stat-value">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Heatmap */}
        <section className="card" style={{ marginBottom: 16 }} aria-label="Practice calendar">
          <div className="panel-head">
            <div className="block-title">
              <span className="icon-tile orange" style={{ width: 32, height: 32, borderRadius: 9 }}>
                <Icon name="calendar" size={16} />
              </span>
              Practice calendar
            </div>
            <span className="panel-meta">
              {solvedThisYear} {solvedThisYear === 1 ? "day" : "days"} solved in {currentYear}
            </span>
          </div>
          <Heatmap data={heatmap} />
          <div className="heatmap-legend">
            <span>Less</span>
            <span className="heatmap-legend-dot" />
            <span className="heatmap-legend-dot solved" />
            <span>More</span>
          </div>
        </section>

        <div className="panels-grid">
          {/* Topics */}
          <section className="card" aria-label="Topics solved">
            <div className="panel-head">
              <div className="block-title">
                <span className="icon-tile orange" style={{ width: 32, height: 32, borderRadius: 9 }}>
                  <Icon name="layers" size={16} />
                </span>
                Topics solved
              </div>
            </div>
            {topicList.length === 0 ? (
              <div className="empty-box">
                <span className="empty-box-icon">
                  <Icon name="layers" size={19} />
                </span>
                <p className="empty-box-title">No topics yet</p>
                <p className="empty-box-text">Solve your first daily problem to see your topic breakdown here.</p>
              </div>
            ) : (
              topicList.map(([t, cnt]) => (
                <div key={t} className="topic-row">
                  <div className="topic-row-head">
                    <span className="topic-name">{t}</span>
                    <span className="topic-count">{cnt}</span>
                  </div>
                  <div className="topic-bar">
                    <div className="topic-bar-fill" style={{ width: `${(cnt / maxT) * 100}%` }} />
                  </div>
                </div>
              ))
            )}
          </section>

          {/* Recent activity */}
          <section className="card" aria-label="Recent activity">
            <div className="panel-head">
              <div className="block-title">
                <span className="icon-tile green" style={{ width: 32, height: 32, borderRadius: 9 }}>
                  <Icon name="clock" size={16} />
                </span>
                Recent activity
              </div>
            </div>
            {recentSolved.length === 0 ? (
              <div className="empty-box">
                <span className="empty-box-icon">
                  <Icon name="clock" size={19} />
                </span>
                <p className="empty-box-title">No activity yet</p>
                <p className="empty-box-text">Solve today&apos;s problem to start building your history.</p>
              </div>
            ) : (
              <div className="activity-list">
                {recentSolved.map((d) => (
                  <div key={d.date} className="activity-row">
                    <div className="activity-left">
                      <span className="activity-dot" />
                      <span className="activity-topic">{d.topic || "Practice"}</span>
                    </div>
                    <span className="activity-date">{d.date}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Bookmarks */}
        <section className="card" aria-label="Bookmarked questions">
          <div className="panel-head">
            <div className="block-title">
              <span className="icon-tile blue" style={{ width: 32, height: 32, borderRadius: 9 }}>
                <Icon name="bookmark" size={16} />
              </span>
              Bookmarked questions
            </div>
            <span className="panel-meta">
              {bookmarks.length} saved
            </span>
          </div>

          {bookmarks.length === 0 ? (
            <div className="empty-box">
              <span className="empty-box-icon">
                <Icon name="bookmark" size={19} />
              </span>
              <p className="empty-box-title">No bookmarks yet</p>
              <p className="empty-box-text">
                Use the bookmark button on any daily problem to save it here for later revision.
              </p>
            </div>
          ) : (
            <div className="bookmark-list">
              {bookmarks.map((bm) => (
                <article key={bm.id} className="bookmark-item">
                  <div className="bookmark-top">
                    <p className="bookmark-question">{bm.question}</p>
                    <button
                      type="button"
                      className="btn-icon btn-icon-sm"
                      onClick={() => handleRemove(bm.id)}
                      aria-label="Remove bookmark"
                      title="Remove bookmark"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                  <div className="bookmark-meta">
                    {bm.difficulty && <span className={DIFF_MAP[bm.difficulty] || "diff-medium"}>{bm.difficulty}</span>}
                    {bm.topic && <span className="badge">{bm.topic}</span>}
                    {bm.company && bm.company !== "General" && bm.company !== "Any" && (
                      <span className="badge badge-blue">{bm.company}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function buildHeatmap(days) {
  const map = {};
  days.forEach((d) => {
    map[d.date] = d.solved;
  });
  const today = new Date();
  const result = [];
  for (let i = 363; i >= 0; i--) {
    const d = addDays(today, -i);
    const key = getLocalDateKey(d);
    result.push({ date: key, solved: !!map[key], dow: d.getDay() });
  }
  return result;
}

function Heatmap({ data }) {
  const weeks = [];
  let week = [];
  const fd = data[0]?.dow ?? 0;
  for (let i = 0; i < fd; i++) week.push(null);
  for (const d of data) {
    week.push(d);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) weeks.push(week);

  return (
    <div className="heatmap-scroll">
      <div className="heatmap-grid">
        {weeks.map((wk, wi) => (
          <div key={wi} className="heatmap-week">
            {wk.map((d, di) =>
              !d ? (
                <div key={di} style={{ width: 12, height: 12 }} />
              ) : (
                <div
                  key={di}
                  title={`${d.date}${d.solved ? " — Solved" : ""}`}
                  className={`heatmap-cell${d.solved ? " solved" : ""}`}
                />
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProgressPage;
