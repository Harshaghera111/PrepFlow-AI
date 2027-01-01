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
  {
    question:
      "Given an integer array nums, find the contiguous subarray with the largest sum and return that sum. Example: nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4] → Output: 6 (the subarray [4, -1, 2, 1]).",
    hint: "Use Kadane's algorithm: keep a running sum, reset it to the current number whenever it drops below zero, and track the best sum seen so far.",
    difficulty: "Medium",
    topic: "Arrays",
    company: "Amazon",
  },
  {
    question:
      "Given an integer array nums, return all the triplets [nums[i], nums[j], nums[k]] such that i < j < k and nums[i] + nums[j] + nums[k] == 0. The solution set must not contain duplicate triplets.",
    hint: "Sort the array first, then fix one pointer i and use two pointers (left, right) for the remaining pair. Skip duplicates as you move the pointers.",
    difficulty: "Medium",
    topic: "Two Pointers",
    company: "Meta",
  },
  {
    question:
      "Given an m x n 2D binary grid where '1' represents land and '0' represents water, return the number of islands. An island is surrounded by water and is formed by connecting adjacent land cells horizontally or vertically.",
    hint: "Scan the grid; every time you find an unvisited '1', start a DFS or BFS to flood-fill all connected land cells (marking them visited) and increase your island count by one.",
    difficulty: "Medium",
    topic: "Graphs",
    company: "Amazon",
  },
  {
    question:
      "You are climbing a staircase with n steps. You can climb either 1 or 2 steps at a time. In how many distinct ways can you climb to the top? Example: n = 3 → Output: 3 (1+1+1, 1+2, 2+1).",
    hint: "The number of ways to reach step i is the sum of the ways to reach step i-1 and step i-2. Use two variables to build the sequence iteratively instead of a full array.",
    difficulty: "Easy",
    topic: "Dynamic Programming",
    company: "Google",
  },
  {
    question:
      "Given an array of intervals where intervals[i] = [start, end], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the input intervals. Example: [[1,3],[2,6],[8,10],[15,18]] → [[1,6],[8,10],[15,18]].",
    hint: "Sort the intervals by their start time first. Then walk through them: if the next interval starts before or at the current end, extend the current interval; otherwise start a new one.",
    difficulty: "Medium",
    topic: "Sorting",
    company: "Google",
  },
  {
    question:
      "Given a sorted array of distinct integers nums and a target value, return the index of the target if it exists, otherwise return -1. Your algorithm must run in O(log n) time. Example: nums = [-1, 0, 3, 5, 9, 12], target = 9 → Output: 4.",
    hint: "Use binary search: maintain low and high pointers, check the middle element, and halve the search range each step based on whether the middle value is smaller or larger than the target.",
    difficulty: "Easy",
    topic: "Binary Search",
    company: "Microsoft",
  },
  {
    question:
      "Design a stack that supports push, pop, top, and retrieving the minimum element in constant time O(1). Implement the MinStack class.",
    hint: "Maintain two stacks: one for regular values and one to track minimums. Push to the min stack only when the new value is less than or equal to the current minimum.",
    difficulty: "Medium",
    topic: "Stack",
    company: "Amazon",
  },
];

const FALLBACK_NEWS = [
  { title: "Tech headlines are temporarily unavailable. Tap refresh to try again.", source: "PrepFlow AI", url: "", time: "" },
];

// ── "Give me a different one" history ────────────────────────────────────────

const RECENT_QUESTIONS_KEY = "prepflow_recent_questions";
const SEEN_NEWS_KEY = "prepflow_seen_news";

function readStoredList(key, max) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(raw)
      ? raw.filter((item) => typeof item === "string" && item.trim()).slice(0, max)
      : [];
  } catch {
    return [];
  }
}

function writeStoredList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // storage unavailable (private mode) — ignore
  }
}

function normalizeForCompare(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenSet(text) {
  return new Set(normalizeForCompare(text).split(" ").filter((word) => word.length > 2));
}

function isSimilarText(a, b) {
  const na = normalizeForCompare(a);
  const nb = normalizeForCompare(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.length >= 40 && nb.length >= 40 && (na.includes(nb) || nb.includes(na))) return true;
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (ta.size === 0 || tb.size === 0) return false;
  let shared = 0;
  for (const token of ta) if (tb.has(token)) shared++;
  const union = ta.size + tb.size - shared;
  return union > 0 && shared / union >= 0.7;
}

function isAvoidedText(text, avoid = []) {
  return avoid.some((item) => isSimilarText(text, item));
}

// Keep a short history so the server can avoid repeating what the user saw.
function rememberQuestion(question) {
  const trimmed = String(question || "").trim();
  if (!trimmed) return;
  const recent = readStoredList(RECENT_QUESTIONS_KEY, 6);
  const next = [trimmed.slice(0, 220), ...recent.filter((item) => !isSimilarText(item, trimmed))].slice(0, 6);
  writeStoredList(RECENT_QUESTIONS_KEY, next);
}

function rememberNews(articles) {
  const titles = (articles || [])
    .map((a) => String(a?.title || "").trim())
    .filter((title) => title.length > 8 && title !== FALLBACK_NEWS[0].title);
  if (titles.length === 0) return;
  const seen = readStoredList(SEEN_NEWS_KEY, 20);
  const merged = [...titles];
  for (const old of seen) {
    if (!merged.some((t) => isSimilarText(t, old))) merged.push(old);
  }
  writeStoredList(SEEN_NEWS_KEY, merged.slice(0, 20));
}

function pickFallbackQuestion(topic, company, avoid = []) {
  const wantedTopic = topic && topic !== "Any" ? topic : null;
  const wantedCompany = company && company !== "Any" ? company : null;

  // Match the requested focus when possible, prefer unseen questions, and
  // never relabel a question with a topic it isn't actually about.
  const fresh = FALLBACK_QUESTIONS.filter((q) => !isAvoidedText(q.question, avoid));
  const filterByFocus = (pool) => {
    let list = pool;
    if (wantedTopic) {
      const sameTopic = list.filter((q) => q.topic.toLowerCase() === wantedTopic.toLowerCase());
      if (sameTopic.length > 0) list = sameTopic;
    }
    if (wantedCompany) {
      const sameCompany = list.filter((q) => q.company.toLowerCase() === wantedCompany.toLowerCase());
      if (sameCompany.length > 0) list = sameCompany;
    }
    return list;
  };

  let candidates = filterByFocus(fresh);
  if (candidates.length === 0) candidates = filterByFocus(FALLBACK_QUESTIONS);

  const q = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    ...q,
    topic: wantedTopic && q.topic.toLowerCase() === wantedTopic.toLowerCase() ? wantedTopic : q.topic,
    company: wantedCompany && q.company.toLowerCase() === wantedCompany.toLowerCase() ? wantedCompany : q.company,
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
 * Recent questions/headlines are remembered so refreshes return unseen content.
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
          const articles = normalizeArticles(parsedData.articles);
          rememberQuestion(parsedData.question);
          rememberNews(articles);
          return {
            question: parsedData.question,
            hint: parsedData.hint,
            news: parsedData.news || "",
            articles,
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

  const avoidQuestions = readStoredList(RECENT_QUESTIONS_KEY, 6);
  const avoidNews = readStoredList(SEEN_NEWS_KEY, 20);

  const requestOnce = async () => {
    const params = new URLSearchParams({ topic, company });
    if (force) params.set("force", "1");
    params.set("nonce", `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
    if (avoidQuestions.length > 0) params.set("avoid", avoidQuestions.join("||"));
    if (avoidNews.length > 0) params.set("avoidNews", avoidNews.join("||"));

    const response = await fetch(`/api/daily?${params.toString()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Daily API HTTP ${response.status}`);
    const data = await parseJsonSafe(response);
    if (!data?.question || !data?.hint) throw new Error("Invalid daily API response");
    return data;
  };

  let result;
  try {
    // Ask for a previously unseen question; retry if the server sends back
    // something that matches what the user has already seen.
    const maxAttempts = force && avoidQuestions.length > 0 ? 2 : 1;
    let data = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      data = await requestOnce();
      if (!isAvoidedText(data.question, avoidQuestions)) break;
    }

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

    rememberQuestion(result.question);
    if (result.source !== "local-fallback") rememberNews(result.articles);
  } catch (err) {
    console.warn("Daily API unavailable — using local fallback question:", err.message);
    const fallback = pickFallbackQuestion(topic, company, avoidQuestions);
    result = {
      ...fallback,
      articles: FALLBACK_NEWS,
      news: "",
      source: "local-fallback",
    };
  }

  if (!isFiltered && result.source !== "local-fallback") {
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
  const avoid = readStoredList(SEEN_NEWS_KEY, 20);
  const isFallbackList = (articles) =>
    Array.isArray(articles) &&
    articles.length === 1 &&
    articles[0].title === FALLBACK_NEWS[0].title;

  let best = null;
  try {
    const maxAttempts = avoid.length > 0 ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const params = new URLSearchParams({
        t: Date.now().toString(),
        nonce: Math.random().toString(36).slice(2, 8),
      });
      if (avoid.length > 0) params.set("avoid", avoid.join("||"));

      const response = await fetch(`/api/news?${params.toString()}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`News API HTTP ${response.status}`);
      const data = await parseJsonSafe(response);
      const articles = normalizeArticles(data?.articles);
      best = articles;
      // Accept as soon as the payload contains at least one unseen headline
      // (or when the server had to fall back to a placeholder list).
      if (isFallbackList(articles) || articles.some((a) => !isAvoidedText(a.title, avoid))) break;
    }
  } catch (err) {
    console.warn("News API unavailable:", err.message);
    return FALLBACK_NEWS;
  }

  if (best && !isFallbackList(best)) rememberNews(best);
  return best || FALLBACK_NEWS;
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
