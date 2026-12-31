// Landing — student-focused product page for PrepFlow AI
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Brand } from "../components/Brand";
import Icon from "../components/Icon";

const STEPS = [
  {
    num: "1",
    title: "Set your focus",
    text: "Choose a topic or company — or keep the daily mix. You get one relevant interview-style problem instead of an endless backlog.",
  },
  {
    num: "2",
    title: "Think it through",
    text: "Reveal a hint only if you're stuck, then write your solution in code or explain your approach in plain English.",
  },
  {
    num: "3",
    title: "Get feedback & build momentum",
    text: "AI tells you what's working and what to improve. Mark the problem solved to grow your streak and track progress.",
  },
];

const FEATURES = [
  {
    icon: "target",
    color: "orange",
    title: "One focused daily problem",
    text: "A single interview-style question each day, matched to the topic or company you want to practice.",
  },
  {
    icon: "lightbulb",
    color: "yellow",
    title: "Hints that guide, not spoil",
    text: "Get a nudge in the right direction when you're stuck — without giving away the whole solution.",
  },
  {
    icon: "message",
    color: "blue",
    title: "Feedback on code or explanation",
    text: "Not ready to code? Explain your approach in plain English and get clear, actionable AI feedback.",
  },
  {
    icon: "terminal",
    color: "green",
    title: "Run code in five languages",
    text: "JavaScript, Python, Java, C++ and TypeScript — with instant output right beside the problem.",
  },
  {
    icon: "chart",
    color: "orange",
    title: "Streaks, heatmap & bookmarks",
    text: "Stay consistent with a daily streak calendar, see your progress by topic, and save questions to revisit.",
  },
  {
    icon: "listChecks",
    color: "blue",
    title: "PrepFlow Pulse for your week",
    text: "Track assignments, hackathons and study sessions with deadlines and reminders in one calm place.",
  },
];

const TOPICS = [
  "Arrays",
  "Strings",
  "Hashing",
  "Two Pointers",
  "Stack",
  "Binary Search",
  "Sorting",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Google",
  "Amazon",
  "Meta",
  "Microsoft",
  "Apple",
  "Netflix",
  "Uber",
];

function Landing({ theme, onToggleTheme, onStartDemo }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const startDemo = () => {
    closeMenu();
    onStartDemo();
  };

  return (
    <div className="landing">
      {/* Top nav */}
      <nav className="landing-nav">
        <div className="container landing-nav-inner">
          <Brand to="/" />

          <div className="nav-links landing-nav-links">
            <a href="#how-it-works" className="nav-link">
              How it works
            </a>
            <a href="#features" className="nav-link">
              Features
            </a>
            <a href="#topics" className="nav-link">
              Topics
            </a>
          </div>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="btn-icon"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
            </button>

            <Link to="/login" className="btn btn-secondary desktop-only">
              Sign in
            </Link>
            <button type="button" className="btn btn-primary desktop-only" onClick={startDemo}>
              Start practice
            </button>

            <button
              type="button"
              className="btn-icon landing-hamburger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="landing-mobile-menu"
            >
              <Icon name={menuOpen ? "x" : "menu"} size={19} />
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="landing-mobile-menu"
            className="mobile-menu landing-mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
          >
            <div className="mobile-menu-inner">
              <a href="#how-it-works" className="nav-link" onClick={closeMenu}>
                How it works
              </a>
              <a href="#features" className="nav-link" onClick={closeMenu}>
                Features
              </a>
              <a href="#topics" className="nav-link" onClick={closeMenu}>
                Topics
              </a>
              <div className="mobile-menu-actions">
                <Link to="/login" className="btn btn-secondary" onClick={closeMenu}>
                  Sign in
                </Link>
                <button type="button" className="btn btn-primary" onClick={startDemo}>
                  Start practice
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="landing-main">
        {/* Hero */}
        <section className="landing-hero">
          <div className="container">
            <div className="hero-grid">
              <motion.div
                className="hero-content"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              >
                <span className="hero-eyebrow">
                  <span className="hero-eyebrow-dot">
                    <Icon name="sparkles" size={11} />
                  </span>
                  Built for students preparing for placements
                </span>

                <h1 className="hero-title">
                  Build real interview confidence, <span className="hero-highlight">one problem a day.</span>
                </h1>

                <p className="hero-lead">
                  PrepFlow AI gives you a focused daily coding question, helpful hints when you&apos;re stuck, and
                  instant feedback on your code or explanation — so you always know what to practice next.
                </p>

                <div className="hero-actions">
                  <button type="button" className="btn btn-primary btn-lg" onClick={startDemo}>
                    Start daily challenge
                    <Icon name="arrowRight" size={17} />
                  </button>
                  <Link to="/login" className="btn btn-secondary btn-lg">
                    Sign in to save progress
                  </Link>
                </div>

                <div className="hero-meta">
                  <span className="hero-meta-item">
                    <Icon name="checkCircle" size={15} />
                    No account needed to try
                  </span>
                  <span className="hero-meta-item">
                    <Icon name="checkCircle" size={15} />
                    Works on phone &amp; desktop
                  </span>
                  <span className="hero-meta-item">
                    <Icon name="checkCircle" size={15} />
                    Free to use
                  </span>
                </div>
              </motion.div>

              {/* Product preview */}
              <motion.div
                className="hero-preview"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: "easeOut" }}
              >
                <div className="preview-card">
                  <div className="preview-top">
                    <span className="preview-label">
                      <Icon name="target" size={13} />
                      Today&apos;s problem
                    </span>
                    <span className="badge badge-green">Easy · Hashing</span>
                  </div>

                  <div className="preview-problem">
                    <strong>Two Sum</strong>
                    Given an array of integers nums and a target, return the indices of the two numbers that add up to
                    the target.
                  </div>

                  <pre className="preview-code">
                    <span className="tok-kw">function</span> <span className="tok-fn">twoSum</span>(nums, target) {"{"}
                    {"\n"}  <span className="tok-kw">const</span> seen = <span className="tok-kw">new</span> Map();
                    {"\n"}  <span className="tok-kw">for</span> (<span className="tok-kw">let</span> i = 0; i &lt; nums.length; i++) {"{"}
                    {"\n"}    <span className="tok-kw">const</span> need = target - nums[i];
                    {"\n"}    <span className="tok-kw">if</span> (seen.has(need)) <span className="tok-kw">return</span> [seen.get(need), i];
                    {"\n"}    seen.set(nums[i], i);
                    {"\n"}  {"}"}
                    {"\n"}{"}"}
                  </pre>

                  <div className="preview-result">
                    <span className="preview-result-icon">
                      <Icon name="check" size={14} strokeWidth={2.6} />
                    </span>
                    <div>
                      <div className="preview-result-title">Correct — O(n) time, O(n) space</div>
                      <div className="preview-result-text">
                        Clean single-pass solution. Mention why one pass is enough to make your explanation stronger.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="preview-float">
                  <Icon name="flame" size={15} />
                  7 day streak
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="landing-section" id="how-it-works">
          <div className="container">
            <div className="landing-section-head">
              <span className="eyebrow">A simple daily routine</span>
              <h2 className="landing-section-title">Three steps. Fifteen focused minutes.</h2>
              <p className="landing-section-lead">
                No overwhelming backlog or confusing dashboards. A clear routine that helps you build momentum and
                actually understand the patterns behind interview questions.
              </p>
            </div>

            <div className="steps-grid">
              {STEPS.map((step) => (
                <div key={step.num} className="step-card">
                  <span className="step-number">{step.num}</span>
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-text">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="landing-section" id="features">
          <div className="container">
            <div className="landing-section-head">
              <span className="eyebrow">Everything you need to practice well</span>
              <h2 className="landing-section-title">Built for the way students actually study</h2>
              <p className="landing-section-lead">
                Practice, check your thinking, track your consistency and plan your week — all in one focused workspace.
              </p>
            </div>

            <div className="features-grid">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="feature-card">
                  <span className={`icon-tile ${feature.color} feature-icon`}>
                    <Icon name={feature.icon} size={19} />
                  </span>
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-text">{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Topics */}
        <section className="landing-section" id="topics" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="card" style={{ padding: "clamp(22px, 4vw, 32px)" }}>
              <span className="eyebrow">Practice what interviews test</span>
              <h2 className="landing-section-title" style={{ fontSize: "clamp(21px, 2.6vw, 26px)", marginBottom: 8 }}>
                Topics and companies, ready when you are
              </h2>
              <p className="landing-section-lead" style={{ maxWidth: 620 }}>
                Filter your daily problem by the data structures and patterns that come up most in placements — or
                practice with questions styled around top tech companies.
              </p>
              <div className="topic-cloud">
                {TOPICS.map((item) => (
                  <span key={item} className="topic-pill">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="landing-section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="cta-band">
              <div>
                <h2 className="cta-band-title">Ready to make practice a habit?</h2>
                <p className="cta-band-text">
                  Start with today&apos;s challenge — no account needed. Create a free account whenever you&apos;re
                  ready to save your streak, progress and bookmarks.
                </p>
              </div>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={startDemo}>
                  Start daily challenge
                  <Icon name="arrowRight" size={17} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} PrepFlow AI · Built for students preparing for placements.</span>
          <div className="footer-links">
            <Link to="/login" className="footer-link">
              Sign in
            </Link>
            <Link to="/privacy" className="footer-link">
              Privacy
            </Link>
            <Link to="/terms" className="footer-link">
              Terms
            </Link>
            <a
              href="https://github.com/Harshaghera111/PrepFlow-AI"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <Icon name="github" size={14} />
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
