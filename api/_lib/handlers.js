// Shared server-side handlers for PrepFlow AI.
// Used by Vercel serverless functions (api/*.js) and by the Vite dev middleware
// (vite.config.js) so local development behaves the same as production.
//
// All secrets live in server environment variables (never VITE_ prefixed):
//   GEMINI_API_KEY, GROQ_API_KEY, NEWS_API_KEY, N8N_WEBHOOK_URL
//   PISTON_URL (self-hosted/whitelisted Piston, optional)
//   JUDGE0_URL / JUDGE0_API_KEY (Judge0 CE, optional — defaults to ce.judge0.com)
//   PAIZA_API_KEY (optional — defaults to Paiza's free public runner, "guest")

// ── Local fallback question bank (last resort when every AI source fails) ─────

const FALLBACK_QUESTIONS = [
  {
    question:
      "Given an array of integers, find two numbers such that they add up to a specific target. Return the indices of the two numbers. Each input has exactly one solution, and you may not use the same element twice. Example: nums = [2, 7, 11, 15], target = 9 → Output: [0, 1]",
    hint: "Use a hash map to store each number and its index as you iterate. For each number, check if (target - current number) already exists in the map.",
    difficulty: "Easy",
    topic: "Hashing",
    company: "Amazon",
  },
  {
    question:
      "Given a string s, find the length of the longest substring without repeating characters. Example: s = 'abcabcbb' → Output: 3 (the answer is 'abc').",
    hint: "Use the sliding window technique with two pointers and a Set to track characters in the current window. Shrink the left pointer when a duplicate is found.",
    difficulty: "Medium",
    topic: "Strings",
    company: "Amazon",
  },
  {
    question:
      "Reverse a linked list. Given the head of a singly linked list, reverse the list and return the reversed list. Example: 1→2→3→4→5 → 5→4→3→2→1",
    hint: "Iterate through the list keeping track of three pointers: prev (null initially), curr (head), and next. At each step, reverse the link and advance all three pointers.",
    difficulty: "Easy",
    topic: "Linked List",
    company: "Google",
  },
  {
    question:
      "Given a binary tree, return its maximum depth. The maximum depth is the number of nodes along the longest path from the root node down to the farthest leaf node.",
    hint: "Use DFS recursion. The depth of a node is 1 + max(depth of left child, depth of right child). Base case: null node returns 0.",
    difficulty: "Easy",
    topic: "Trees",
    company: "Google",
  },
  {
    question:
      "Given an integer array nums, return all the triplets [nums[i], nums[j], nums[k]] such that i ≠ j, i ≠ k, j ≠ k, and nums[i] + nums[j] + nums[k] == 0. The solution set must not contain duplicate triplets.",
    hint: "Sort the array first, then use a fixed pointer i and a two-pointer approach (left, right) for the remaining pair. Skip duplicates by checking if current element equals previous.",
    difficulty: "Medium",
    topic: "Two Pointers",
    company: "Meta",
  },
  {
    question:
      "Design a stack that supports push, pop, top, and retrieving the minimum element in constant time O(1). Implement the MinStack class.",
    hint: "Maintain two stacks: one for regular values and one to track minimums. Push to the min stack only when the new value is ≤ the current minimum.",
    difficulty: "Medium",
    topic: "Stack",
    company: "Amazon",
  },
  {
    question:
      "Given a string containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. An input string is valid if every open bracket is closed by the same type of bracket in the correct order.",
    hint: "Use a stack. Push opening brackets onto the stack. For closing brackets, check if the stack's top matches — if not, return false. Valid if stack is empty at end.",
    difficulty: "Easy",
    topic: "Stack",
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
];

const FALLBACK_NEWS = [
  { title: "OpenAI releases new reasoning model with improved capabilities", source: "TechCrunch", url: "", time: "" },
  { title: "Google DeepMind announces breakthrough in protein structure prediction", source: "Nature", url: "", time: "" },
  { title: "Meta open-sources new AI coding assistant for developers", source: "The Verge", url: "", time: "" },
  { title: "Microsoft Azure expands AI services with new developer tools", source: "ZDNet", url: "", time: "" },
  { title: "Stack Overflow: TypeScript overtakes JavaScript in developer preference", source: "InfoQ", url: "", time: "" },
];

function json(status, body) {
  return { status, body };
}

// ── "Give me a different one" helpers ────────────────────────────────────────

// Parses the `avoid` / `avoidNews` query param. Clients send recent items
// joined by "||" (capped so the URL stays short).
function parseAvoidList(value, maxItems = 8, maxLength = 260) {
  if (!value) return [];
  const parts = Array.isArray(value) ? value : [value];
  const items = [];
  for (const part of parts) {
    for (const raw of String(part).split(/\|\||\n/)) {
      const trimmed = raw.trim();
      if (trimmed.length < 8) continue;
      if (items.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) continue;
      items.push(trimmed.slice(0, maxLength));
      if (items.length >= maxItems) return items;
    }
  }
  return items;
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

// Coarse similarity check: exact match, containment for longer texts, or high
// token overlap (catches AI rewordings of the same question).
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

function shuffleCopy(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Puts unseen items first (shuffled) so a refresh visibly changes the content,
// then fills remaining slots with the other items.
function rotateItems(items, avoid = [], limit = items.length) {
  const fresh = shuffleCopy(
    items.filter((item) => !isAvoidedText(typeof item === "string" ? item : item.title, avoid))
  );
  const freshSet = new Set(fresh);
  const rest = shuffleCopy(items.filter((item) => !freshSet.has(item)));
  return [...fresh, ...rest].slice(0, limit);
}

function filterQuestionsByFocus(pool, wantedTopic, wantedCompany) {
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
}

function pickFallbackQuestion(topic, company, avoid = []) {
  const wantedTopic = topic && topic !== "Any" ? topic : null;
  const wantedCompany = company && company !== "Any" ? company : null;

  // Prefer a question the user hasn't just seen, and never mislabel a question
  // with a topic/company it isn't actually about.
  const fresh = FALLBACK_QUESTIONS.filter((q) => !isAvoidedText(q.question, avoid));
  let candidates = filterQuestionsByFocus(fresh, wantedTopic, wantedCompany);
  if (candidates.length === 0) {
    candidates = filterQuestionsByFocus(FALLBACK_QUESTIONS, wantedTopic, wantedCompany);
  }

  const q = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    ...q,
    topic: wantedTopic && q.topic.toLowerCase() === wantedTopic.toLowerCase() ? wantedTopic : q.topic,
    company: wantedCompany && q.company.toLowerCase() === wantedCompany.toLowerCase() ? wantedCompany : q.company,
  };
}

// ── n8n webhook (primary source) ──────────────────────────────────────────────

async function fetchFromN8N(env) {
  const base = env.N8N_WEBHOOK_URL || env.VITE_API_URL;
  if (!base) return null;
  try {
    const url = `${base}${base.includes("?") ? "&" : "?"}t=${Date.now()}`;
    // Only simple headers on GET so the browser/node request avoids a CORS preflight.
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;

    const data = await response.json();
    if (!data?.question || !data?.hint) return null;

    return {
      question: String(data.question).trim(),
      hint: String(data.hint).trim(),
      news: data.news ? String(data.news).trim() : null,
    };
  } catch {
    return null;
  }
}

function parseN8NNews(newsText) {
  if (!newsText) return FALLBACK_NEWS;

  const lines = newsText
    .split(/\n+/)
    .map((l) => l.replace(/^\s*[\d]+[.)]\s*|^[-•*]\s*/, "").trim())
    .filter((l) => l.length > 8);

  if (lines.length === 0) {
    return [{ title: newsText, source: "PrepFlow AI", url: "", time: "" }];
  }

  return lines.map((title) => ({ title, source: "PrepFlow AI", url: "", time: "" }));
}

// ── Gemini (fallback question generator) ─────────────────────────────────────

function extractJson(text) {
  const cleaned = String(text || "").replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function fetchQuestionFromGemini(topic, company, env, avoid = []) {
  const key = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY;
  if (!key) return null;

  const topicClause = topic && topic !== "Any" ? ` about ${topic}` : "";
  const companyClause = company && company !== "Any" ? ` commonly asked at ${company}` : "";
  const avoidClause =
    avoid.length > 0
      ? `\n\nThe user has ALREADY seen the following questions. Do NOT repeat them, reword them, or ask a close variation — pick a genuinely different problem:\n${avoid
          .map((q, i) => `${i + 1}. ${q}`)
          .join("\n")}\n`
      : "";

  const buildPrompt = (retryNote = "") =>
    `You are a coding interview assistant. Generate ONE fresh coding interview question${topicClause}${companyClause} suitable for a software engineering interview (algorithm or data structures). Vary the problem pattern and avoid overused textbook questions when a good alternative fits the topic. Also provide a helpful hint that guides without giving away the solution.${avoidClause}
${retryNote ? `${retryNote}\n` : ""}Random seed for variety: ${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.

Respond ONLY with valid JSON (no markdown, no extra text):
{
  "question": "The full question text here",
  "hint": "A helpful hint here",
  "difficulty": "Easy" or "Medium" or "Hard",
  "topic": "exact topic e.g. Arrays, Trees, Dynamic Programming, Graphs, Strings, Sorting, Hashing, Two Pointers, Binary Search, Stack",
  "company": "${company !== "Any" ? company : "Google"}"
}`;

  // Gemini 2.0/2.5 Flash are retired for new API keys (2026); 3.5 Flash Lite is
  // the current lightweight model. Override with GEMINI_MODEL if needed.
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  // Extra attempt when we must avoid repeating an earlier question; the retry
  // also absorbs transient Gemini 503/overload responses.
  const maxAttempts = avoid.length > 0 ? 3 : 2;
  let rejectedQuestion = "";

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const retryNote = rejectedQuestion
        ? `Your previous suggestion (${rejectedQuestion.slice(0, 140)}) was too close to a question the user already saw. Return a COMPLETELY DIFFERENT problem.`
        : "";
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(retryNote) }] }],
          generationConfig: { temperature: 0.95, maxOutputTokens: 700 },
        }),
      });
      if (!response.ok) continue;

      const result = await response.json();
      const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const parsed = extractJson(rawText);
      if (!parsed?.question || !parsed?.hint) continue;

      const questionText = String(parsed.question).trim();
      if (isAvoidedText(questionText, avoid)) {
        rejectedQuestion = questionText;
        continue;
      }

      return {
        question: questionText,
        hint: String(parsed.hint).trim(),
        difficulty: ["Easy", "Medium", "Hard"].includes(parsed.difficulty) ? parsed.difficulty : "Medium",
        topic: parsed.topic || (topic !== "Any" ? topic : "General"),
        company: parsed.company || (company !== "Any" ? company : "General"),
      };
    } catch {
      // try again
    }
  }
  return null;
}

// ── NewsAPI (fallback news) ───────────────────────────────────────────────────

function parseNewsAPIArticles(articles) {
  return articles
    .filter((a) => a.title && a.title !== "[Removed]")
    .map((a) => ({
      title: a.title,
      source: a.source?.name || "Unknown",
      url: a.url || "",
      time: a.publishedAt
        ? new Date(a.publishedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
        : "",
    }));
}

async function fetchNewsArticles(env, { exclude = [], limit = 5 } = {}) {
  const key = env.NEWS_API_KEY || env.VITE_NEWS_API_KEY;
  if (!key) return null;

  try {
    // Pull a larger pool than we display so a refresh can rotate to unseen
    // headlines instead of showing the same top 5 every time.
    const url = `https://newsapi.org/v2/top-headlines?category=technology&pageSize=40&language=en&apiKey=${encodeURIComponent(key)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    const parsed = parseNewsAPIArticles(data?.articles || []);
    if (parsed.length === 0) return null;
    return rotateItems(parsed, exclude, limit);
  } catch {
    return null;
  }
}

// ── Public handlers ───────────────────────────────────────────────────────────

export async function handleDaily({ query = {}, env = {} } = {}) {
  const topic = String(query.topic || "Any");
  const company = String(query.company || "Any");
  const isFiltered = topic !== "Any" || company !== "Any";
  const avoidQuestions = parseAvoidList(query.avoid, 8, 260);
  const avoidNews = parseAvoidList(query.avoidNews, 20, 160);

  let question;
  let hint;
  let difficulty;
  let returnedTopic;
  let returnedCompany;
  let articles;
  let newsRaw = "";
  let source;

  const n8nResult = isFiltered ? null : await fetchFromN8N(env);

  if (n8nResult) {
    question = n8nResult.question;
    hint = n8nResult.hint;
    newsRaw = n8nResult.news || "";
    difficulty = "Medium";
    returnedTopic = topic !== "Any" ? topic : "General";
    returnedCompany = company !== "Any" ? company : "General";
    articles = rotateItems(parseN8NNews(n8nResult.news), avoidNews);
    source = "n8n";
  } else {
    const [questionData, newsArticles] = await Promise.all([
      fetchQuestionFromGemini(topic, company, env, avoidQuestions),
      fetchNewsArticles(env, { exclude: avoidNews }),
    ]);
    const q = questionData || pickFallbackQuestion(topic, company, avoidQuestions);
    question = q.question;
    hint = q.hint;
    difficulty = q.difficulty || "Medium";
    returnedTopic = q.topic || (topic !== "Any" ? topic : "General");
    returnedCompany = q.company || (company !== "Any" ? company : "General");
    articles = newsArticles || rotateItems(FALLBACK_NEWS, avoidNews);
    source = questionData ? "gemini" : "fallback";
  }

  return json(200, {
    question,
    hint,
    difficulty,
    topic: returnedTopic,
    company: returnedCompany,
    articles,
    news: newsRaw,
    source,
  });
}

export async function handleNews({ query = {}, env = {} } = {}) {
  const avoidNews = parseAvoidList(query.avoid, 20, 160);

  const n8nData = await fetchFromN8N(env);
  if (n8nData?.news) {
    return json(200, { articles: rotateItems(parseN8NNews(n8nData.news), avoidNews), source: "n8n" });
  }

  const articles = await fetchNewsArticles(env, { exclude: avoidNews });
  if (articles) return json(200, { articles, source: "newsapi" });

  return json(200, { articles: rotateItems(FALLBACK_NEWS, avoidNews), source: "fallback" });
}

// ── Code execution (server-side proxy) ────────────────────────────────────────
//
// The old public Piston instance is whitelist-only since Feb 2026, so code
// execution now goes through this endpoint with two provider options:
//   1. Piston (self-hosted or whitelisted) when PISTON_URL is configured
//   2. Judge0 CE — JUDGE0_URL + optional JUDGE0_API_KEY (defaults to the free
//      public ce.judge0.com instance, which is best-effort)
// JavaScript also has an in-browser fallback in the client (runner.js).

const RUN_LANGUAGES = {
  javascript: { piston: ["javascript", "js", "node"], judge0: 63, filename: "solution.js" },
  typescript: { piston: ["typescript", "ts"], judge0: 74, filename: "solution.ts" },
  python: { piston: ["python", "python3", "py"], judge0: 71, filename: "solution.py" },
  java: { piston: ["java"], judge0: 62, filename: "Solution.java" },
  cpp: { piston: ["c++", "cpp", "g++"], judge0: 54, filename: "solution.cpp" },
};

async function runWithPiston({ language, code, stdin, env }) {
  if (!env.PISTON_URL) return null;
  const base = String(env.PISTON_URL).replace(/\/+$/, "");

  try {
    // Resolve the installed runtime version (self-hosted instances may differ).
    const runtimesRes = await fetch(`${base}/runtimes`, { signal: AbortSignal.timeout(8000) });
    if (!runtimesRes.ok) return null;
    const runtimes = await runtimesRes.json();
    const aliases = RUN_LANGUAGES[language].piston;

    let runtime = null;
    for (const alias of aliases) {
      runtime = runtimes.find(
        (r) => r.language === alias || (Array.isArray(r.aliases) && r.aliases.includes(alias))
      );
      if (runtime) break;
    }
    if (!runtime) return null;

    const response = await fetch(`${base}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: runtime.language,
        version: runtime.version,
        files: [{ name: RUN_LANGUAGES[language].filename, content: code }],
        stdin: stdin || "",
        run_timeout: 8000,
        compile_timeout: 12000,
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const compile = data.compile || {};
    const run = data.run || {};
    const compileFailed = compile.code !== undefined && compile.code !== 0;

    return {
      stdout: compileFailed ? "" : run.stdout || "",
      stderr: compileFailed ? compile.stderr || compile.output || "Compilation failed" : run.stderr || "",
      exitCode: compileFailed ? compile.code : run.code ?? 0,
      time: Number(run.time) || 0,
      source: "piston",
    };
  } catch {
    return null;
  }
}

async function runWithJudge0({ language, code, stdin, env }) {
  const base = String(env.JUDGE0_URL || "https://ce.judge0.com").replace(/\/+$/, "");
  const headers = { "Content-Type": "application/json" };
  if (env.JUDGE0_API_KEY) headers["X-Auth-Token"] = env.JUDGE0_API_KEY;

  try {
    const response = await fetch(`${base}/submissions?wait=true&base64_encoded=false`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        source_code: code,
        language_id: RUN_LANGUAGES[language].judge0,
        stdin: stdin || "",
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || typeof data !== "object" || data.status?.id === undefined) return null;

    const accepted = data.status.id === 3;
    const compileOutput = data.compile_output || "";
    const stderr = data.stderr || compileOutput || (accepted ? "" : data.status.description || "");
    const status = data.status.description || "Error";

    return {
      stdout: data.stdout || "",
      stderr: stderr || (accepted ? "" : status),
      exitCode: accepted ? 0 : 1,
      time: Number(data.time) || 0,
      source: "judge0",
    };
  } catch {
    return null;
  }
}

// Paiza.io's free public runner needs no API key and supports all five
// languages PrepFlow offers. Requests are asynchronous: create a job, then poll
// until it reports "completed".
const PAIZA_LANGUAGES = {
  javascript: "javascript",
  typescript: "typescript",
  python: "python3",
  java: "java",
  cpp: "cpp",
};

async function runWithPaiza({ language, code, stdin, env }) {
  const lang = PAIZA_LANGUAGES[language];
  if (!lang) return null;

  const base = String(env.PAIZA_URL || "https://api.paiza.io").replace(/\/+$/, "");
  const apiKey = env.PAIZA_API_KEY || "guest";

  try {
    const createRes = await fetch(`${base}/runners/create`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        source_code: code,
        language: lang,
        input: stdin || "",
        api_key: apiKey,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!createRes.ok) return null;
    const created = await createRes.json().catch(() => null);
    if (!created?.id) return null;

    let details = null;
    for (let attempt = 0; attempt < 16; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 350 : 500));
      const detailsRes = await fetch(
        `${base}/runners/get_details?id=${encodeURIComponent(created.id)}&api_key=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!detailsRes.ok) continue;
      details = await detailsRes.json().catch(() => null);
      if (details?.status === "completed") break;
    }

    if (!details || details.status !== "completed") {
      return {
        stdout: "",
        stderr: "Execution timed out. Check for infinite loops or very large inputs.",
        exitCode: 1,
        time: 0,
        source: "paiza",
      };
    }

    const buildFailed =
      details.build_exit_code !== null &&
      details.build_exit_code !== undefined &&
      String(details.build_exit_code) !== "0";
    const exitRaw = details.exit_code;
    const exitNum = Number(exitRaw);
    const succeeded = details.result === "success" && (Number.isNaN(exitNum) || exitNum === 0);
    const timedOut = String(details.result || "").includes("timeout") || String(details.status || "").includes("timeout");

    let stderr = "";
    if (buildFailed) stderr = details.build_stderr || "Compilation failed.";
    else if (details.stderr) stderr = details.stderr;
    else if (timedOut) stderr = "Execution timed out. Check for infinite loops or very large inputs.";
    else if (!succeeded) stderr = details.result || "Runtime error.";

    return {
      stdout: buildFailed ? "" : details.stdout || "",
      stderr,
      exitCode: buildFailed ? Number(details.build_exit_code) || 1 : succeeded ? 0 : exitNum || 1,
      time: Number(details.time) || 0,
      source: "paiza",
    };
  } catch {
    return null;
  }
}

export async function handleRun({ method, body, env = {} } = {}) {
  if (method && method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const { language, code, stdin = "" } = body || {};
  if (!RUN_LANGUAGES[language]) {
    return json(400, {
      stdout: "",
      stderr: "Unsupported language.",
      exitCode: 1,
      time: 0,
    });
  }
  if (typeof code !== "string" || !code.trim()) {
    return json(400, {
      stdout: "",
      stderr: "Write some code before running it.",
      exitCode: 1,
      time: 0,
    });
  }
  if (code.length > 20000) {
    return json(413, {
      stdout: "",
      stderr: "Code is too long to run (max 20,000 characters).",
      exitCode: 1,
      time: 0,
    });
  }

  // Order: an explicitly configured Piston → Paiza (free, works out of the box)
  // → Judge0 (defaults to the best-effort public CE instance).
  const result =
    (await runWithPiston({ language, code, stdin, env })) ||
    (await runWithPaiza({ language, code, stdin, env })) ||
    (await runWithJudge0({ language, code, stdin, env }));

  if (result) return json(200, result);

  return json(503, {
    stdout: "",
    stderr:
      "Code execution is temporarily unavailable. JavaScript runs in your browser; for other languages try again shortly or use Check Answer for AI feedback.",
    exitCode: 1,
    time: 0,
    unavailable: true,
  });
}

// Gemini fallback for answer evaluation. Keeps checking usable when Groq is
// rate-limited, its key is invalid, or only a Gemini key is configured.
async function evaluateWithGemini({ key, systemPrompt, userPrompt, env }) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 400, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );
    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("Gemini evaluate error:", response.status, errorText.slice(0, 300));
      return null;
    }

    const result = await response.json();
    const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = extractJson(rawText);
    if (!parsed || typeof parsed.feedback !== "string") return null;

    return {
      correct: typeof parsed.correct === "boolean" ? parsed.correct : null,
      feedback: parsed.feedback || "No feedback available.",
      suggestion: parsed.suggestion || "",
    };
  } catch {
    return null;
  }
}

export async function handleCheckAnswer({ method, body, env = {} } = {}) {
  if (method && method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const { question, answer, mode = "code", language = "javascript" } = body || {};

  if (!question || typeof question !== "string" || !answer || typeof answer !== "string" || !answer.trim()) {
    return json(400, {
      correct: null,
      feedback: "Missing question or answer. Please try again.",
      suggestion: "",
    });
  }
  if (answer.length > 20000 || question.length > 8000) {
    return json(413, {
      correct: null,
      feedback: "Your answer is too long to evaluate. Please shorten it and try again.",
      suggestion: "",
    });
  }

  const groqKey = env.GROQ_API_KEY || env.VITE_GROQ_API_KEY;
  const geminiKey = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY;
  if (!groqKey && !geminiKey) {
    return json(200, {
      correct: null,
      feedback: "Answer checking is not configured yet. Add GROQ_API_KEY or GEMINI_API_KEY to the server environment.",
      suggestion: "",
    });
  }

  const modeLabel = mode === "code" ? `${language} code solution` : "plain English explanation of the approach";
  const systemPrompt =
    "You are a coding interview evaluator. Evaluate answers concisely and accurately. Always respond with valid JSON only — no markdown, no extra text.";
  const userPrompt = `Question: ${question}

User's ${modeLabel}:
${answer}

Evaluate this answer. Respond ONLY with this JSON:
{"correct": true_or_false, "feedback": "2-3 sentences on correctness and quality", "suggestion": "one improvement tip or empty string if perfect"}`;

  // Groq retired llama-3.1-8b-instant; gpt-oss-20b is the current fast model.
  // Override with GROQ_MODEL if needed.
  const groqModel = env.GROQ_MODEL || "openai/gpt-oss-20b";
  let groqRateLimited = false;

  // 1) Groq (primary)
  if (groqKey) {
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: groqModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 400,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (response.ok) {
        const result = await response.json();
        const rawText = result?.choices?.[0]?.message?.content ?? "{}";
        const parsed = extractJson(rawText) || {};
        if (typeof parsed.feedback === "string") {
          return json(200, {
            correct: typeof parsed.correct === "boolean" ? parsed.correct : null,
            feedback: parsed.feedback || "No feedback available.",
            suggestion: parsed.suggestion || "",
          });
        }
      } else {
        const errorText = await response.text().catch(() => "");
        if (response.status === 429) groqRateLimited = true;
        console.error("Groq API error:", response.status, errorText.slice(0, 300));
      }
    } catch (err) {
      console.error("Groq request failed:", err?.message || err);
    }
  }

  // 2) Gemini fallback
  if (geminiKey) {
    const fallback = await evaluateWithGemini({ key: geminiKey, systemPrompt, userPrompt, env });
    if (fallback) return json(200, fallback);
  }

  return json(200, {
    correct: null,
    feedback: groqRateLimited
      ? "Rate limit hit. Please wait a moment and try again."
      : "Evaluation service unavailable. Please try again shortly.",
    suggestion: "",
  });
}
