import { handleRun } from "./_lib/handlers.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const result = await handleRun({ method: req.method, body: req.body, env: process.env });
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error("api/run error:", err);
    return res.status(500).json({
      stdout: "",
      stderr: "Code execution failed — please try again.",
      exitCode: 1,
      time: 0,
    });
  }
}
