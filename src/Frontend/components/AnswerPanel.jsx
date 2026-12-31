// AnswerPanel — code editor + plain-English explainer with AI feedback
import React, { useState } from "react";
import { checkAnswer } from "../../Backend/services/api";
import { runCode } from "../../Backend/services/runner";
import Icon from "./Icon";

const LANGS = ["javascript", "python", "java", "cpp", "typescript"];
const LANG_LABEL = { javascript: "JavaScript", python: "Python", java: "Java", cpp: "C++", typescript: "TypeScript" };
const LANG_EXT = { javascript: "js", python: "py", java: "java", cpp: "cpp", typescript: "ts" };
const STARTERS = {
  javascript: "// Write your solution here\nfunction solution() {\n  \n}\n\nconsole.log(solution());",
  python: "# Write your solution here\ndef solution():\n    pass\n\nprint(solution())",
  java: "// Write your solution here\npublic class Solution {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, PrepFlow!\");\n    }\n}",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    cout << \"Hello, PrepFlow!\" << endl;\n    return 0;\n}",
  typescript: "// Write your solution here\nfunction solution(): void {\n  \n}\n\nconsole.log(solution());",
};

function AnswerPanel({ question, onSolved, onResult }) {
  const [mode, setMode] = useState("code");
  const [lang, setLang] = useState("javascript");
  const [code, setCode] = useState(STARTERS.javascript);
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [output, setOutput] = useState(null);
  const [checking, setChecking] = useState(false);
  const [running, setRunning] = useState(false);

  const changeLang = (nextLang) => {
    setLang(nextLang);
    setCode(STARTERS[nextLang]);
    setOutput(null);
    setResult(null);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setResult(null);
  };

  const handleRun = async () => {
    if (!code.trim() || running) return;
    setRunning(true);
    setOutput(null);
    setOutput(await runCode(code, lang));
    setRunning(false);
  };

  const handleCheck = async () => {
    if (checking) return;
    const answer = mode === "code" ? code : text;
    if (!answer.trim()) return;
    setChecking(true);
    setResult(null);
    const res = await checkAnswer(question, answer, mode, lang);
    setResult(res);
    onResult?.(res);
    setChecking(false);
    if (res?.correct) onSolved?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const { selectionStart: start, selectionEnd: end, value } = e.target;
      const nextValue = `${value.slice(0, start)}  ${value.slice(end)}`;
      e.target.value = nextValue;
      e.target.selectionStart = e.target.selectionEnd = start + 2;
      setCode(nextValue);
      return;
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleCheck();
    }
  };

  const tone = result ? (result.correct === true ? "success" : result.correct === false ? "error" : "warn") : "";
  const resultIcon = result?.correct === true ? "checkCircle" : result?.correct === false ? "x" : "alert";
  const resultLabel =
    result?.correct === true ? "Correct!" : result?.correct === false ? "Needs improvement" : "Couldn't evaluate";

  const canSubmit = mode === "code" ? Boolean(code.trim()) : Boolean(text.trim());

  return (
    <section className="card answer-card fade-in" aria-label="Your answer">
      {/* Header */}
      <div className="answer-head">
        <div className="answer-head-title">
          <span className="icon-tile blue" style={{ width: 36, height: 36, borderRadius: 10 }}>
            <Icon name="terminal" size={17} />
          </span>
          <div>
            <h2 className="answer-title">Your answer</h2>
            <p className="answer-subtitle">Write code or explain your approach — get focused AI feedback.</p>
          </div>
        </div>

        <div className="segmented" role="group" aria-label="Answer mode">
          <button
            type="button"
            className={`segmented-btn${mode === "code" ? " active" : ""}`}
            onClick={() => switchMode("code")}
            aria-pressed={mode === "code"}
          >
            <Icon name="code" size={14} />
            Code
          </button>
          <button
            type="button"
            className={`segmented-btn${mode === "english" ? " active" : ""}`}
            onClick={() => switchMode("english")}
            aria-pressed={mode === "english"}
          >
            <Icon name="message" size={14} />
            Explain
          </button>
        </div>
      </div>

      {mode === "code" ? (
        <>
          {/* Language bar */}
          <div className="answer-subbar">
            <span className="subbar-label">Language</span>
            {LANGS.map((l) => (
              <button
                key={l}
                type="button"
                className={`lang-tab${lang === l ? " active" : ""}`}
                onClick={() => changeLang(l)}
                aria-pressed={lang === l}
              >
                {LANG_LABEL[l]}
              </button>
            ))}
            <span className="lang-note">
              {lang === "javascript" ? "Runs locally in your browser" : "Runs on our server"}
            </span>
          </div>

          {/* Editor */}
          <div className="editor-pad">
            <div className="code-wrap">
              <div className="code-titlebar">
                <span className="code-dot" style={{ background: "#ff5f57" }} />
                <span className="code-dot" style={{ background: "#ffbd2e" }} />
                <span className="code-dot" style={{ background: "#28c840" }} />
                <span className="code-filename">solution.{LANG_EXT[lang]}</span>
                <span className="code-shortcut">Ctrl + Enter to check</span>
              </div>
              <textarea
                className="code-textarea"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                aria-label={`Code editor (${LANG_LABEL[lang]})`}
                placeholder={`Write your ${LANG_LABEL[lang]} solution here...`}
              />
            </div>
          </div>

          {/* Output */}
          {output && (
            <div className="output-panel fade-in">
              <div className="output-head">
                <span>Output</span>
                <span className={`output-status ${output.exitCode === 0 ? "ok" : "fail"}`}>
                  <Icon name={output.exitCode === 0 ? "checkCircle" : "alert"} size={13} />
                  {output.exitCode === 0 ? "Passed" : `Exit code ${output.exitCode}`}
                  {output.time > 0 && <span className="muted">· {output.time}s</span>}
                </span>
              </div>
              <pre className={`output-body${output.stderr && !output.stdout ? " error" : ""}`}>
                {output.stdout || output.stderr || "(no output)"}
              </pre>
            </div>
          )}
        </>
      ) : (
        <div className="english-body">
          <p className="explain-help">
            Not ready to code? Describe your approach step by step — the algorithm, data structures, and why it works.
            The AI will review your thinking and suggest improvements.
          </p>
          <textarea
            className="explain-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleCheck();
              }
            }}
            aria-label="Describe your approach in plain English"
            placeholder="Example: I'd use a hash map to store each number's index as I scan the array. For every number, I check whether target minus the current number has already been seen..."
          />
        </div>
      )}

      {/* Action bar */}
      <div className="answer-actions">
        <span className="answer-actions-hint">
          <Icon name="info" size={14} />
          <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to check
        </span>
        <div className="answer-actions-group">
          {mode === "code" && (
            <button type="button" className="btn btn-secondary" onClick={handleRun} disabled={running || checking || !code.trim()}>
              <Icon name={running ? "refresh" : "play"} size={15} className={running ? "spin-anim" : ""} />
              {running ? "Running…" : "Run code"}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={handleCheck} disabled={checking || running || !canSubmit}>
            <Icon name={checking ? "refresh" : "sparkles"} size={16} className={checking ? "spin-anim" : ""} />
            {checking ? "Checking…" : "Check answer"}
          </button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className={`result-box ${tone} fade-in`} role="status" aria-live="polite">
          <div className="result-head">
            <Icon name={resultIcon} size={18} strokeWidth={2.2} />
            <span className="result-title">{resultLabel}</span>
          </div>
          <p className="result-feedback">{result.feedback}</p>
          {result.suggestion && (
            <div className="result-tip">
              <Icon name="lightbulb" size={15} />
              <span>
                <strong>Tip:</strong> {result.suggestion}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default AnswerPanel;
