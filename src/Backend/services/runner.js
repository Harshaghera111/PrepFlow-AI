// Code runner service.
//
// JavaScript runs locally in a sandboxed Web Worker (works offline, no network).
// Other languages go through our own /api/run endpoint, which proxies to a
// configured Piston / Judge0 instance (see api/_lib/handlers.js).

const SUPPORTED = new Set(["javascript", "python", "java", "cpp", "typescript"]);

function runJavaScriptLocally(code, stdin, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const started = performance.now();
    let settled = false;
    let blobUrl = "";
    let worker;
    let timer = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        worker?.terminate();
      } catch {
        // ignore
      }
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      resolve({ ...result, time: Number(((performance.now() - started) / 1000).toFixed(2)) });
    };

    try {
      // The worker shadows console methods so user code cannot spam the page
      // console; its output is streamed back via postMessage.
      const workerSource = `
        let out = "";
        const format = (v) => {
          try {
            if (typeof v === "string") return v;
            if (v === undefined) return "undefined";
            return JSON.stringify(v);
          } catch {
            return String(v);
          }
        };
        const print = (...args) => { out += args.map(format).join(" ") + "\\n"; };
        console.log = print;
        console.info = print;
        console.warn = print;
        console.error = print;
        self.onmessage = (event) => {
          try {
            const stdin = event.data.stdin || "";
            // Provide a minimal readline-style helper for common snippets.
            globalThis.prompt = () => stdin;
            const fn = new Function("stdin", event.data.code + "\\n//# sourceURL=prepflow-user-code.js");
            const result = fn(stdin);
            if (result !== undefined && out === "") out = format(result) + "\\n";
            self.postMessage({ ok: true, stdout: out });
          } catch (err) {
            self.postMessage({
              ok: false,
              stdout: out,
              stderr: (err && err.stack) ? String(err.stack) : String(err),
            });
          }
        };
      `;

      const blob = new Blob([workerSource], { type: "application/javascript" });
      blobUrl = URL.createObjectURL(blob);
      worker = new Worker(blobUrl);

      timer = setTimeout(() => {
        finish({
          stdout: "",
          stderr: `Execution timed out after ${timeoutMs / 1000}s. Check for infinite loops.`,
          exitCode: 1,
        });
      }, timeoutMs);

      worker.onmessage = (event) => {
        const data = event.data || {};
        if (data.ok) {
          finish({ stdout: data.stdout || "", stderr: "", exitCode: 0 });
        } else {
          finish({ stdout: data.stdout || "", stderr: data.stderr || "Runtime error", exitCode: 1 });
        }
      };

      worker.onerror = (event) => {
        finish({
          stdout: "",
          stderr: event.message || "Failed to run JavaScript.",
          exitCode: 1,
        });
      };

      worker.postMessage({ code, stdin });
    } catch (err) {
      finish({ stdout: "", stderr: `Runner error: ${err.message}`, exitCode: 1 });
    }
  });
}

/**
 * Runs code and resolves with the execution result.
 * @param {string} code - Source code to execute
 * @param {string} language - "javascript" | "python" | "java" | "cpp" | "typescript"
 * @param {string} stdin - Optional stdin input
 * @returns {Promise<{stdout: string, stderr: string, exitCode: number, time: number}>}
 */
export async function runCode(code, language = "javascript", stdin = "") {
  if (!SUPPORTED.has(language)) {
    return { stdout: "", stderr: `Unsupported language: ${language}`, exitCode: 1, time: 0 };
  }

  // JavaScript works everywhere, even without a server-side runner.
  if (language === "javascript") {
    return runJavaScriptLocally(code, stdin);
  }

  try {
    const response = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, code, stdin }),
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!data) {
      return {
        stdout: "",
        stderr: "Runner service unavailable. Please try again.",
        exitCode: 1,
        time: 0,
      };
    }

    return {
      stdout: data.stdout || "",
      stderr: data.stderr || "",
      exitCode: typeof data.exitCode === "number" ? data.exitCode : 0,
      time: Number(data.time) || 0,
    };
  } catch (err) {
    return {
      stdout: "",
      stderr: `Runner error: ${err.message}. Check your internet connection.`,
      exitCode: 1,
      time: 0,
    };
  }
}
