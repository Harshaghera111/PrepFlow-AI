import { handleCheckAnswer } from "./_lib/handlers.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const result = await handleCheckAnswer({
      method: req.method,
      body: req.body,
      env: process.env,
    });
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error("api/check-answer error:", err);
    return res.status(500).json({
      correct: null,
      feedback: "Evaluation failed — please try again.",
      suggestion: "",
    });
  }
}
