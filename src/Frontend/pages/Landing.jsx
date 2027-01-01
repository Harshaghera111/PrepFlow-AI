// Landing — student-focused product page for PrepFlow AI
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Brand } from "../components/Brand";
import Icon from "../components/Icon";

const STEPS = [
  {
    num: "01",
    icon: "target",
    color: "orange",
    time: "2 min",
    title: "Set your focus",
    text: "Choose a topic or company — or keep the daily mix. You get one relevant interview-style problem instead of an endless backlog.",
  },
  {
    num: "02",
    icon: "lightbulb",
    color: "yellow",
    time: "10 min",
    title: "Think it through",
    text: "Reveal a hint only if you're stuck, then write your solution in code or explain your approach in plain English.",
  },
  {
    num: "03",
    icon: "message",
    color: "green",
    time: "3 min",
    title: "Check & keep momentum",
    text: "AI tells you what's working and what to improve. Mark the problem solved to grow your streak and track progress.",
  },
];

const FEATURES = [
  {
    icon: "target",
    color: "orange",
    wide: true,
    visual: "problem",
    title: "One focused daily problem",
    text: "A single interview-style question each day, matched to the topic or company you want to practice. No 500-problem backlog — just today's rep.",
  },
  {
    icon: "lightbulb",
    color: "yellow",
    wide: true,
    visual: "hint",
    title: "Hints that guide, not spoil",
    text: "Stuck? Reveal a nudge in the right direction that points you toward the pattern — without handing over the answer.",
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
    visual: "langs",
    title: "Run code in five languages",
    text: "JavaScript, Python, Java, C++ and TypeScript — with instant output right beside the problem.",
  },
  {
    icon: "chart",
    color: "orange",
    title: "Streaks, heatmap & bookmarks",
    text: "Stay consistent with a daily streak chain, see your progress by topic, and save questions to revisit.",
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
];

const COMPANIES = ["Google", "Amazon", "Meta", "Microsoft", "Apple", "Netflix", "Uber"];

function BentoVisual({ type }) {
  if (type === "problem") {
    return (
      <div className="bento-visual bv-problem" aria-hidden="true">
        <div className="bv-problem-head">
          <span className="bv-mono">Today · 01</span>
          <span className="diff-easy">Easy</span>
        </div>
        <div className="bv-problem-title">Two Sum</div>
        <div className="bv-lines">
          <span />
          <span style={{ width: "78%" }} />
          <span style={{ width: "54%" }} />
        </div>
      </div>
    );
  }
  if (type === "hint") {
    return (
      <div className="bento-visual bv-hint" aria-hidden="true">
        <span className="bv-hint-label">
          <Icon name="lightbulb" size={12} />
          Hint
        </span>
        <span className="bv-hint-text">Store each number&apos;s complement in a hash map as you scan…</span>
      </div>
    );
  }
  if (type === "langs") {
    return (
      <div className="bento-visual bv-langs" aria-hidden="true">
        {["JS", "TS", "PY", "JAVA", "C++"].map((lang) => (
          <span key={lang} className="bv-lang">
            {lang}
          </span>
        ))}
      </div>
    );
  }
  return null;
}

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
              The flow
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
                The flow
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
                <span className="hero-kicker">
                  <span className="hero-kicker-dot" />
                  Daily coding practice for students
                </span>

                <h1 className="hero-title">
                  Build real interview confidence,{" "}
                  <span className="hero-highlight">one problem a day.</span>
                </h1>

                <p className="hero-lead">
                  PrepFlow AI gives you a focused daily coding question, helpful hints when you&apos;re stuck, and
                  instant feedback on your code or explanation — so you always know what to practice next.
                </p>

                <div className="hero-actions">
                  <button type="button" className="btn btn-primary btn-lg" onClick={startDemo}>
                    Start today&apos;s challenge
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

              {/* Hero desk — a snapshot of the practice workspace */}
              <motion.div
                className="hero-desk"
                aria-hidden="true"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: "easeOut" }}
              >
                <span className="desk-braces">{`{ }`}</span>

                <div className="desk-card desk-problem">
                  <div className="desk-card-top">
                    <span className="desk-tab">Today · 01</span>
                    <span className="diff-easy">Easy</span>
                  </div>
                  <div className="desk-problem-title">Two Sum</div>
                  <p className="desk-problem-text">
                    Given an array of integers <code>nums</code> and a target, return the indices of the two numbers
                    that add up to the target.
                  </p>
                  <div className="desk-chips">
                    <span className="mono-chip">Hashing</span>
                    <span className="mono-chip">~15 min</span>
                  </div>
                </div>

                <div className="desk-note">
                  <span className="desk-note-label">
                    <Icon name="lightbulb" size={13} />
                    Hint
                  </span>
                  <p>Think hash map. As you scan, check if the complement already exists.</p>
                </div>

                <div className="desk-card desk-code">
                  <div className="desk-code-bar">
                    <span className="code-dot" style={{ background: "#ff6b6b" }} />
                    <span className="code-dot" style={{ background: "#ffd166" }} />
                    <span className="code-dot" style={{ background: "#3ddc97" }} />
                    <span className="desk-code-file">twoSum.js</span>
                    <span className="desk-code-run">
                      <Icon name="play" size={10} />
                      Run
                    </span>
                  </div>
                  <pre className="preview-code">
                    <span className="tok-kw">function</span> <span className="tok-fn">twoSum</span>(nums, target) {"{"}
                    {"\n"}  <span className="tok-kw">const</span> seen = <span className="tok-kw">new</span> Map();
                    {"\n"}  <span className="tok-kw">for</span> (<span className="tok-kw">let</span> i = 0; i &lt; nums.length; i++) {"{"}
                    {"\n"}    <span className="tok-kw">const</span> need = target - nums[i];
                    {"\n"}    <span className="tok-kw">if</span> (seen.has(need)) {"{"}
                    {"\n"}      <span className="tok-kw">return</span> [seen.get(need), i];
                    {"\n"}    {"}"}
                    {"\n"}    seen.set(nums[i], i);
                    {"\n"}  {"}"}
                    {"\n"}{"}"}
                  </pre>
                  <div className="desk-result">
                    <span className="preview-result-icon">
                      <Icon name="check" size={12} strokeWidth={2.8} />
                    </span>
                    <div>
                      <div className="preview-result-title">Correct — O(n) time, O(n) space</div>
                      <div className="preview-result-text">Clean single-pass solution.</div>
                    </div>
                  </div>
                </div>

                <div className="desk-streak">
                  <div className="desk-streak-head">
                    <Icon name="flame" size={15} />
                    <strong>7 day streak</strong>
                  </div>
                  <div className="desk-streak-days">
                    {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
                      <span key={i} className={`desk-day${i === 6 ? " today" : ""}`}>
                        {day}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Scrolling topic tape */}
        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...TOPICS, ...COMPANIES, ...TOPICS, ...COMPANIES].map((item, i) => (
              <span className="marquee-item" key={`${item}-${i}`}>
                {item}
                <Icon name="sparkles" size={11} />
              </span>
            ))}
          </div>
        </div>

        {/* How it works — the daily flow */}
        <section className="landing-section" id="how-it-works">
          <div className="container">
            <div className="landing-section-head">
              <span className="eyebrow">The daily flow</span>
              <h2 className="landing-section-title">
                Three steps. <span className="marker-under">Fifteen focused minutes.</span>
              </h2>
              <p className="landing-section-lead">
                No overwhelming backlog or confusing dashboards. A clear routine that helps you build momentum and
                actually understand the patterns behind interview questions.
              </p>
            </div>

            <div className="flow-steps">
              {STEPS.map((step) => (
                <article key={step.num} className="flow-step-card">
                  <div className="flow-step-top">
                    <span className="flow-step-num">{step.num}</span>
                    <span className={`icon-tile ${step.color}`}>
                      <Icon name={step.icon} size={18} />
                    </span>
                  </div>
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-text">{step.text}</p>
                  <span className="flow-step-time">
                    <Icon name="clock" size={12} />
                    {step.time}
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Features — bento */}
        <section className="landing-section" id="features">
          <div className="container">
            <div className="landing-section-head">
              <span className="eyebrow">Everything you need to practice well</span>
              <h2 className="landing-section-title">Built for the way students actually study</h2>
              <p className="landing-section-lead">
                Practice, check your thinking, track your consistency and plan your week — all in one focused workspace.
              </p>
            </div>

            <div className="bento-grid">
              {FEATURES.map((feature, index) => (
                <article key={feature.title} className={`bento-card${feature.wide ? " wide" : ""}`}>
                  <div className="bento-top">
                    <span className={`icon-tile ${feature.color}`}>
                      <Icon name={feature.icon} size={19} />
                    </span>
                    <span className="bento-index">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-text">{feature.text}</p>
                  {feature.visual && <BentoVisual type={feature.visual} />}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Topics & companies — focus board */}
        <section className="landing-section" id="topics" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="focus-board">
              <div className="focus-board-head">
                <div>
                  <span className="eyebrow">Choose your focus</span>
                  <h2 className="landing-section-title" style={{ fontSize: "clamp(22px, 2.8vw, 30px)", marginBottom: 8 }}>
                    Practice what interviews actually test
                  </h2>
                  <p className="landing-section-lead" style={{ maxWidth: 560 }}>
                    Filter your daily problem by the patterns that come up most in placements — or practice with
                    questions styled around top tech companies.
                  </p>
                </div>
                <span className="focus-board-badge">
                  <Icon name="layers" size={14} />
                  {TOPICS.length} topics · {COMPANIES.length} companies
                </span>
              </div>

              <div className="focus-groups">
                <div className="focus-group">
                  <span className="focus-group-label">Topics</span>
                  <div className="sticker-cloud">
                    {TOPICS.map((item) => (
                      <span key={item} className="sticker">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="focus-group">
                  <span className="focus-group-label">Companies</span>
                  <div className="sticker-cloud">
                    {COMPANIES.map((item) => (
                      <span key={item} className="sticker sticker-company">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="landing-section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="cta-band">
              <div className="cta-band-copy">
                <span className="cta-kicker">No backlog. No excuses.</span>
                <h2 className="cta-band-title">
                  Make practice a habit, <span className="hero-highlight">starting today.</span>
                </h2>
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
