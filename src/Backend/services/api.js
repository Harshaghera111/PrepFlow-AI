// ─────────────────────────────────────────────────────────────────────────────
// services/api.js — PrepFlow AI · Client data layer
//
// All AI / news provider calls go through our own server endpoints:
//   GET  /api/daily?topic=...&company=...   → { question, hint, difficulty, topic, company, articles, news, source }
//   GET  /api/news                          → { articles[] }
//   POST /api/check-answer                  → { correct, feedback, suggestion }
//
// In production these are Vercel Functions (api/*.js); in local dev they are
// served by the Vite middleware in vite.config.js. API keys never reach the browser.
// ─────────────────────────────────────────────────────────────────────────────

import { getTodayKey } from "./dateUtils";

const DAILY_CACHE_KEY = "prepflow_daily_data";

// Client-side last-resort question bank (used only if /api/daily is unreachable).
const FALLBACK_QUESTIONS = [
  {
    question:
      "Given an array of integers, find two numbers such that they add up to a specific target. Return the indices of the two numbers. Example: nums = [2, 7, 11, 15], target = 9 → Output: [0, 1]",
    hint: "Use a hash map to store each number and its index as you iterate. For each number, check if (target - current number) already exists in the map.",
    difficulty: "Easy",
    topic: "Hashing",
    company: "Amazon",
  },
  {
    question:
      "Given a string s, find the length of the longest substring without repeating characters. Example: s = 'abcabcbb' → Output: 3 (the answer is 'abc').",
    hint: "Use the sliding window technique with two pointers and a Set to track characters in the current window.",
    difficulty: "Medium",
    topic: "Strings",
    company: "Amazon",
  },
  {
    question:
      "Reverse a linked list. Given the head of a singly linked list, reverse the list and return the reversed list.",
    hint: "Keep three pointers: prev (null), curr (head), and next. Reverse each link as you walk the list.",
    difficulty: "Easy",
    topic: "Linked List",
    company: "Google",
  },
  {
    question:
      "Given a binary tree, return its maximum depth — the number of nodes along the longest path from root to farthest leaf.",
    hint: "Use DFS recursion: depth(node) = 1 + max(depth(left), depth(right)); null returns 0.",
    difficulty: "Easy",
    topic: "Trees",
    company: "Google",
  },
];

const FALLBACK_NEWS = [
  { title: "Tech headlines are temporarily unavailable. Tap refresh to try again.", source: "PrepFlow AI", url: "", time: "" },
];

function pickFallbackQuestion(topic, company) {
  const q = FALLBACK_QUESTIONS[Math.floor(Math.random() * FALLBACK_QUESTIONS.length)];
  return {
    ...q,
    topic: topic && topic !== "Any" ? topic : q.topic,
    company: company && company !== "Any" ? company : q.company,
  };
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function normalizeArticles(articles) {
  if (!Array.isArray(articles) || articles.length === 0) return FALLBACK_NEWS;
  return articles
    .filter((a) => a && typeof a.title === "string" && a.title.trim())
    .map((a) => ({
      title: String(a.title),
      source: a.source ? String(a.source) : "PrepFlow AI",
      url: typeof a.url === "string" ? a.url : "",
      time: a.time ? String(a.time) : "",
    }));
}

// ── Public: Dashboard data ────────────────────────────────────────────────────

/**
 * Fetches today's question + hint + news for the given filters.
 * Non-filtered ("Any"/"Any") results are cached per local day in localStorage.
 */
export async function fetchDashboardData(topic = "Any", company = "Any", force = false) {
  const today = getTodayKey();
  const isFiltered = topic !== "Any" || company !== "Any";

  if (!isFiltered && !force) {
    try {
      const stored = localStorage.getItem(DAILY_CACHE_KEY);
      if (stored) {
        const parsedData = JSON.parse(stored);
        if (parsedData.date === today && parsedData.question && parsedData.hint) {
          return {
            question: parsedData.question,
            hint: parsedData.hint,
            news: parsedData.news || "",
            articles: normalizeArticles(parsedData.articles),
            difficulty: parsedData.difficulty || "Medium",
            topic: parsedData.topic || "General",
            company: parsedData.company || "General",
            source: parsedData.source || "cache",
          };
        }
      }
    } catch {
      localStorage.removeItem(DAILY_CACHE_KEY);
    }
  }

  const params = new URLSearchParams({ topic, company });
  if (force) params.set("force", "1");

  let result;
  try {
    const response = await fetch(`/api/daily?${params.toString()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Daily API HTTP ${response.status}`);
    const data = await parseJsonSafe(response);
    if (!data?.question || !data?.hint) throw new Error("Invalid daily API response");

    result = {
      question: String(data.question),
      hint: String(data.hint),
      difficulty: data.difficulty || "Medium",
      topic: data.topic || (topic !== "Any" ? topic : "General"),
      company: data.company || (company !== "Any" ? company : "General"),
      articles: normalizeArticles(data.articles),
      news: data.news || "",
      source: data.source || "api",
    };
  } catch (err) {
    console.warn("Daily API unavailable — using local fallback question:", err.message);
    const fallback = pickFallbackQuestion(topic, company);
    result = {
      ...fallback,
      articles: FALLBACK_NEWS,
      news: "",
      source: "local-fallback",
    };
  }

  if (!isFiltered) {
    try {
      localStorage.setItem(
        DAILY_CACHE_KEY,
        JSON.stringify({ date: today, ...result })
      );
    } catch {
      // storage quota / private mode — ignore
    }
  }

  return result;
}

// ── Public: Refresh news ──────────────────────────────────────────────────────

export async function fetchMoreNews() {
  try {
    const response = await fetch(`/api/news?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`News API HTTP ${response.status}`);
    const data = await parseJsonSafe(response);
    return normalizeArticles(data?.articles);
  } catch (err) {
    console.warn("News API unavailable:", err.message);
    return FALLBACK_NEWS;
  }
}

// ── Public: Answer checker ────────────────────────────────────────────────────

/**
 * Evaluates a user's answer (code or plain English) via our server endpoint.
 * @returns {Promise<{correct: boolean|null, feedback: string, suggestion: string}>}
 */
export async function checkAnswer(question, answer, mode = "code", language = "javascript") {
  try {
    const response = await fetch("/api/check-answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, answer, mode, language }),
    });
    const data = await parseJsonSafe(response);

    if (!response.ok || !data) {
      return {
        correct: null,
        feedback:
          response.status === 429
            ? "Rate limit hit. Please wait a moment and try again."
            : "Evaluation service unavailable. Please try again.",
        suggestion: "",
      };
    }

    return {
      correct: typeof data.correct === "boolean" ? data.correct : null,
      feedback: data.feedback || "No feedback available.",
      suggestion: data.suggestion || "",
    };
  } catch (err) {
    console.error("checkAnswer error:", err);
    return {
      correct: null,
      feedback: "Evaluation failed — check your internet connection and try again.",
      suggestion: "",
    };
  }
}
