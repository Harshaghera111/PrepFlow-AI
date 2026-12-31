// Dashboard — the student's daily practice workspace
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import AnswerPanel from "../components/AnswerPanel";
import QuestionCard from "../components/QuestionCard";
import HintCard from "../components/HintCard";
import NewsCard from "../components/NewsCard";
import Icon from "../components/Icon";
import { fetchDashboardData, fetchMoreNews } from "../../Backend/services/api";
import {
  getDayProgress,
  markSolved,
  unmarkSolved,
  recordHintUsed,
  addBookmark,
  removeBookmark,
  getBookmarks,
} from "../../Backend/services/db";
import { getTodayKey, daysBetweenKeys } from "../../Backend/services/dateUtils";

const TOPICS = ["Any", "Arrays", "Strings", "Trees", "Graphs", "Dynamic Programming", "Sorting", "Binary Search", "Hashing", "Two Pointers", "Stack"];
const COMPANIES = ["Any", "Google", "Amazon", "Meta", "Microsoft", "Apple", "Netflix", "Uber"];
const DEMO_KEY = "prepflow_demo_progress";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function getTodayLabel() {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
}

// ── Demo-mode progress (persisted locally so refresh keeps the session) ───────

function readDemoProgress() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const today = getTodayKey();
      const streak = p.lastSolvedDate && daysBetweenKeys(p.lastSolvedDate, today) <= 1 ? p.streak || 0 : 0;
      return {
        solved: p.date === today ? !!p.solved : false,
        hintsUsed: p.date === today ? p.hintsUsed || 0 : 0,
        streak,
        lastSolvedDate: p.lastSolvedDate || null,
      };
    }
  } catch {
    localStorage.removeItem(DEMO_KEY);
  }
  return { solved: false, hintsUsed: 0, streak: 0, lastSolvedDate: null };
}

function writeDemoProgress(p) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify({ date: getTodayKey(), ...p }));
  } catch {
    // storage unavailable — ignore
  }
}

function nextDemoStreak(p) {
  const today = getTodayKey();
  if (p.solved) return p.streak;
  if (!p.lastSolvedDate) return p.streak > 0 ? p.streak + 1 : 1;
  const gap = daysBetweenKeys(p.lastSolvedDate, today);
  if (gap === 0) return Math.max(p.streak, 1);
  if (gap === 1) return p.streak + 1;
  return 1;
}

// ── Loading skeletons ─────────────────────────────────────────────────────────

function SkeletonLine({ w = "100%", h = 14, style }) {
  return <div className="skeleton" style={{ width: w, height: h, ...style }} />;
}

function SkeletonQuestion() {
  return (
    <div className="card question-card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="skeleton" style={{ width: 34, height: 34, borderRadius: 10 }} />
          <SkeletonLine w="150px" />
        </div>
        <SkeletonLine w="110px" h={34} style={{ borderRadius: 8 }} />
      </div>
      <div className="skeleton" style={{ height: 132, borderRadius: 12, marginBottom: 18 }} />
      <div style={{ display: "flex", gap: 10 }}>
        <SkeletonLine w="150px" h={40} style={{ borderRadius: 10 }} />
        <SkeletonLine w="120px" h={40} style={{ borderRadius: 10 }} />
      </div>
    </div>
  );
}

function SkeletonAnswer() {
  return (
    <div className="card answer-card">
      <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--border)" }}>
        <SkeletonLine w="220px" />
      </div>
      <div style={{ padding: 20 }}>
        <div className="skeleton" style={{ height: 280, borderRadius: 12 }} />
      </div>
      <div style={{ padding: "14px 22px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <SkeletonLine w="110px" h={36} style={{ borderRadius: 10 }} />
        <SkeletonLine w="140px" h={36} style={{ borderRadius: 10 }} />
      </div>
    </div>
  );
}

function SkeletonSide() {
  return (
    <>
      <div className="card">
        <SkeletonLine w="150px" style={{ marginBottom: 16 }} />
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton" style={{ height: 52, borderRadius: 12, marginBottom: 8 }} />
        ))}
      </div>
      <div className="card">
        <SkeletonLine w="140px" style={{ marginBottom: 14 }} />
        <SkeletonLine w="95%" h={18} />
        <SkeletonLine w="80%" h={18} />
        <SkeletonLine w="55%" />
      </div>
    </>
  );
}

function SessionStep({ num, label, state }) {
  const done = state === "done";
  return (
    <span className={`session-step${state ? ` ${state}` : ""}`}>
      <span className="session-step-num">
        {done ? <Icon name="check" size={11} strokeWidth={2.6} /> : num}
      </span>
      {label}
    </span>
  );
}

export default function DashboardPremium({ user, onStreakChange, onExitDemo }) {
  const [question, setQuestion] = useState("");
  const [hint, setHint] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [topic, setTopic] = useState("General");
  const [articles, setArticles] = useState([]);
  const [newsIndex, setNewsIndex] = useState(0);
  const [newsLoading, setNewsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selTopic, setSelTopic] = useState("Any");
  const [selCompany, setSelCompany] = useState("Any");

  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [streak, setStreak] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [bookmarkId, setBookmarkId] = useState(null);

  const [elapsed, setElapsed] = useState(0);
  const [timerOn, setTimerOn] = useState(false);
  const timerRef = useRef(null);

  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const isDemoMode = !user?.uid;
  const userId = user?.uid;
  const displayName = user?.displayName?.split(" ")[0] || user?.email?.split("@")[0] || "Guest";

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (timerOn) timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [timerOn]);

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const loadData = useCallback(
    async (t = "Any", c = "Any", force = false) => {
      setLoading(true);
      setError("");
      setShowHint(false);
      setAttempted(false);
      setNewsIndex(0);
      setBookmarkId(null);
      setElapsed(0);
      setTimerOn(false);
      try {
        const [api, prog, bookmarks] = await Promise.all([
          fetchDashboardData(t, c, force),
          isDemoMode ? Promise.resolve(readDemoProgress()) : getDayProgress(userId),
          isDemoMode ? Promise.resolve([]) : getBookmarks(userId).catch(() => []),
        ]);
        setQuestion(api.question);
        setHint(api.hint);
        setDifficulty(api.difficulty || "Medium");
        setTopic(api.topic || (t !== "Any" ? t : "General"));
        setArticles(api.articles || []);
        setSolved(!!prog.solved);
        setHintsUsed(prog.hintsUsed || 0);
        setStreak(prog.streak || 0);
        onStreakChange?.(prog.streak || 0);
        const existingBookmark = bookmarks.find((b) => b.question === api.question);
        setBookmarkId(existingBookmark ? existingBookmark.id : null);
        setTimerOn(true);
      } catch (err) {
        setError(err?.message || "Failed to fetch your daily challenge.");
      } finally {
        setLoading(false);
      }
    },
    [userId, isDemoMode, onStreakChange]
  );

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTopicChange = (t) => {
    setSelTopic(t);
    loadData(t, selCompany);
  };

  const handleCompanyChange = (c) => {
    setSelCompany(c);
    loadData(selTopic, c);
  };

  // Single source of truth for marking today's question solved (manual or AI).
  const markTodaySolved = useCallback(async () => {
    if (solved) return;
    setTimerOn(false);

    if (isDemoMode) {
      const p = readDemoProgress();
      const newStreak = nextDemoStreak(p);
      writeDemoProgress({ solved: true, hintsUsed, streak: newStreak, lastSolvedDate: getTodayKey() });
      setSolved(true);
      setStreak(newStreak);
      onStreakChange?.(newStreak);
      return;
    }

    setSolved(true);
    const res = await markSolved(userId, {
      topic,
      question,
      difficulty,
      company: selCompany === "Any" ? "" : selCompany,
    });
    if (res) {
      setStreak(res.streak);
      onStreakChange?.(res.streak);
    } else {
      setSolved(false);
      notify("Couldn't save your progress. Check your connection and try again.");
    }
  }, [solved, isDemoMode, hintsUsed, userId, topic, question, difficulty, selCompany, onStreakChange, notify]);

  const handleSolved = async () => {
    if (solved) {
      setSolved(false);
      if (isDemoMode) {
        const p = readDemoProgress();
        writeDemoProgress({ ...p, solved: false, hintsUsed, streak });
      } else {
        await unmarkSolved(userId);
      }
      return;
    }
    await markTodaySolved();
  };

  const handleAiSolved = async () => {
    if (!solved) await markTodaySolved();
  };

  const handleHint = async () => {
    const next = !showHint;
    setShowHint(next);
    if (next && hintsUsed === 0) {
      if (isDemoMode) {
        const p = readDemoProgress();
        writeDemoProgress({ ...p, hintsUsed: 1 });
        setHintsUsed(1);
      } else {
        await recordHintUsed(userId);
        setHintsUsed(1);
      }
    }
  };

  const handleBookmark = async () => {
    if (isDemoMode) {
      notify("Sign in to save bookmarks.");
      return;
    }
    if (bookmarkId) {
      await removeBookmark(userId, bookmarkId);
      setBookmarkId(null);
      notify("Bookmark removed.");
    } else {
      const id = await addBookmark(userId, { question, hint, difficulty, topic, company: selCompany });
      if (id) {
        setBookmarkId(id);
        notify("Question bookmarked.");
      } else {
        notify("Couldn't save bookmark. Try again.");
      }
    }
  };

  const handleRefreshNews = async () => {
    setNewsLoading(true);
    try {
      const fresh = await fetchMoreNews();
      setArticles(fresh);
      setNewsIndex(0);
    } finally {
      setNewsLoading(false);
    }
  };

  const handleNewQuestion = () => {
    if (loading) return;
    localStorage.removeItem("prepflow_daily_data");
    loadData(selTopic, selCompany, true);
  };

  const stepTwoState = attempted || solved ? "done" : "active";
  const stepThreeState = solved ? "done" : attempted ? "active" : "";

  return (
    <main className="page-shell">
      <div className="container">
        {/* Greeting */}
        <div className="page-head">
          <div>
            <div className="eyebrow">
              <Icon name="sparkles" size={13} />
              Daily practice · {getTodayLabel()}
            </div>
            <h1 className="page-title">
              {getGreeting()}, {displayName}
            </h1>
            <p className="page-subtitle">
              One focused problem a day. Read carefully, try your approach, then use the AI feedback to sharpen your
              thinking.
            </p>
          </div>
          <div className="page-head-actions">
            <Link to="/pulse" className="btn btn-secondary">
              <Icon name="calendar" size={16} />
              Plan your day
            </Link>
          </div>
        </div>

        {isDemoMode && (
          <div className="demo-banner">
            <div className="demo-banner-text">
              <Icon name="info" size={16} />
              <span>
                <strong>You&apos;re exploring in demo mode.</strong> Everything works — progress is saved on this device
                only.
              </span>
            </div>
            <Link to="/login" className="btn btn-primary btn-sm" onClick={onExitDemo}>
              <Icon name="logout" size={14} />
              Sign in to save progress
            </Link>
          </div>
        )}

        {/* Today's plan stepper */}
        <div className="session-strip" aria-label="Today's plan">
          <span className="session-title">
            <Icon name="target" size={15} />
            Today&apos;s plan
          </span>
          <div className="session-steps">
            <SessionStep num="1" label="Read the problem" state={loading ? "" : "done"} />
            <SessionStep num="2" label="Write & check your answer" state={stepTwoState} />
            <SessionStep num="3" label="Mark it solved" state={stepThreeState} />
          </div>
        </div>

        {/* Practice focus */}
        <section className="card filter-card" aria-label="Practice focus">
          <div className="filter-bar">
            <div className="filter-field">
              <label htmlFor="topic-filter" className="filter-label">
                <Icon name="layers" size={12} />
                Topic
              </label>
              <select
                id="topic-filter"
                className="select-input"
                value={selTopic}
                onChange={(e) => handleTopicChange(e.target.value)}
                disabled={loading}
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t === "Any" ? "Any topic" : t}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-field">
              <label htmlFor="company-filter" className="filter-label">
                <Icon name="trophy" size={12} />
                Company
              </label>
              <select
                id="company-filter"
                className="select-input"
                value={selCompany}
                onChange={(e) => handleCompanyChange(e.target.value)}
                disabled={loading}
              >
                {COMPANIES.map((c) => (
                  <option key={c} value={c}>
                    {c === "Any" ? "Any company" : c}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-hint">
              <Icon name="info" size={15} />
              Pick a topic or company for a focused question — changing it loads a fresh problem.
            </div>
          </div>
        </section>

        {/* Workspace */}
        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              className="dashboard-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="dashboard-main">
                <SkeletonQuestion />
                <SkeletonAnswer />
              </div>
              <aside className="dashboard-side">
                <SkeletonSide />
              </aside>
            </motion.div>
          )}

          {!loading && error && (
            <motion.div
              key="error"
              className="card"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              style={{ textAlign: "center", padding: "44px 24px" }}
            >
              <span className="icon-tile red" style={{ width: 46, height: 46, borderRadius: 13, margin: "0 auto 14px" }}>
                <Icon name="alert" size={21} />
              </span>
              <h2 className="block-title" style={{ justifyContent: "center", marginBottom: 6 }}>
                Couldn&apos;t load today&apos;s problem
              </h2>
              <p style={{ color: "var(--text-2)", fontSize: 13.5, marginBottom: 18 }}>{error}</p>
              <button type="button" className="btn btn-primary" onClick={() => loadData(selTopic, selCompany)}>
                <Icon name="refresh" size={15} />
                Try again
              </button>
            </motion.div>
          )}

          {!loading && !error && (
            <motion.div
              key="content"
              className="dashboard-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <div className="dashboard-main">
                <QuestionCard
                  question={question}
                  difficulty={difficulty}
                  topic={topic}
                  solved={solved}
                  showHint={showHint}
                  bookmarkId={bookmarkId}
                  isDemoMode={isDemoMode}
                  loading={loading}
                  onSolved={handleSolved}
                  onHint={handleHint}
                  onBookmark={handleBookmark}
                  onNewQuestion={handleNewQuestion}
                />

                <AnimatePresence initial={false}>
                  {showHint && (
                    <motion.div
                      key="hint"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <HintCard hint={hint} />
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnswerPanel
                  key={question}
                  question={question}
                  userId={isDemoMode ? null : userId}
                  solved={solved}
                  onSolved={handleAiSolved}
                  onResult={() => setAttempted(true)}
                />
              </div>

              <aside className="dashboard-side">
                {/* Momentum card */}
                <section className="card" aria-label="Your momentum">
                  <div className="momentum-head">
                    <div className="block-title">
                      <span className="icon-tile orange" style={{ width: 32, height: 32, borderRadius: 9 }}>
                        <Icon name="flame" size={16} />
                      </span>
                      Your momentum
                    </div>
                    <div className="momentum-timer">
                      <span className="timer-label">{solved ? "Solved in" : timerOn ? "Focus" : "Paused"}</span>
                      <span className={`timer-value${solved ? " done" : ""}`}>{fmt(elapsed)}</span>
                      {!solved && (
                        <button
                          type="button"
                          className="btn-icon btn-icon-sm"
                          onClick={() => setTimerOn((a) => !a)}
                          aria-label={timerOn ? "Pause timer" : "Resume timer"}
                          title={timerOn ? "Pause timer" : "Resume timer"}
                        >
                          <Icon name={timerOn ? "pause" : "play"} size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="momentum-list">
                    <div className={`momentum-row${streak > 0 ? " warm" : ""}`}>
                      <span className="icon-tile orange" style={{ width: 34, height: 34, borderRadius: 9 }}>
                        <Icon name="flame" size={16} />
                      </span>
                      <span className="momentum-label">Current streak</span>
                      <span className="momentum-value">
                        {streak} {streak === 1 ? "day" : "days"}
                      </span>
                    </div>
                    <div className={`momentum-row${solved ? " good" : ""}`}>
                      <span className={`icon-tile${solved ? " green" : ""}`} style={{ width: 34, height: 34, borderRadius: 9 }}>
                        <Icon name={solved ? "checkCircle" : "target"} size={16} />
                      </span>
                      <span className="momentum-label">Today&apos;s problem</span>
                      <span className="momentum-value">{solved ? "Solved" : "In progress"}</span>
                    </div>
                    <div className="momentum-row">
                      <span className="icon-tile yellow" style={{ width: 34, height: 34, borderRadius: 9 }}>
                        <Icon name="lightbulb" size={16} />
                      </span>
                      <span className="momentum-label">Hints used today</span>
                      <span className="momentum-value">{hintsUsed}</span>
                    </div>
                  </div>

                  <p className="momentum-foot">
                    <Icon name="info" size={15} />
                    {solved
                      ? "Nice work today. Come back tomorrow to keep your streak alive."
                      : "Mark the problem solved after you check your answer to keep your streak."}
                  </p>
                </section>

                <NewsCard
                  articles={articles}
                  newsIndex={newsIndex}
                  newsLoading={newsLoading}
                  onPrev={() => setNewsIndex((i) => (i - 1 + articles.length) % articles.length)}
                  onNext={() => setNewsIndex((i) => (i + 1) % articles.length)}
                  onSetIndex={setNewsIndex}
                  onRefresh={handleRefreshNews}
                />
              </aside>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </main>
  );
}
