import { handleNews } from "./_lib/handlers.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store, max-age=0");
  try {
    const result = await handleNews({ query: req.query || {}, env: process.env });
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error("api/news error:", err);
    return res.status(500).json({ error: "Failed to load news." });
  }
}
