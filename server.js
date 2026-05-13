import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3001;
const PAHE_API = "https://animepahe-api-eight.vercel.app";

// In-memory cache
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL) { cache.delete(key); return null; }
  return entry.data;
}
function setCache(key, data) {
  cache.set(key, { data, ts: Date.now() });
}

app.use(cors({ origin: "*" }));
app.use(express.json());

const limiter = rateLimit({ windowMs: 60 * 1000, max: 120 });
app.use(limiter);

async function proxyFetch(path, res) {
  const cached = getCache(path);
  if (cached) return res.json(cached);
  try {
    const r = await fetch(`${PAHE_API}${path}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Referer": "https://animepahe.ru/",
        "Accept": "application/json"
      }
    });
    if (!r.ok) return res.status(r.status).json({ error: `Upstream error ${r.status}` });
    const data = await r.json();
    setCache(path, data);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

// Routes
app.get("/api/home", (req, res) => proxyFetch("/", res));
app.get("/api/search", (req, res) => proxyFetch(`/search?q=${encodeURIComponent(req.query.q || "")}`, res));
app.get("/api/anime/:id", (req, res) => proxyFetch(`/anime/${req.params.id}`, res));
app.get("/api/anime/:id/episodes", (req, res) => {
  const page = req.query.page || 1;
  proxyFetch(`/anime/${req.params.id}/episodes?page=${page}`, res);
});
app.get("/api/episode/:id", (req, res) => {
  const audio = req.query.audio || "sub";
  proxyFetch(`/episode/${req.params.id}?audio=${audio}`, res);
});
app.get("/api/trending", (req, res) => proxyFetch(`/anime?sort=score`, res));
app.get("/api/latest", (req, res) => proxyFetch(`/anime?sort=recently_added`, res));
app.get("/api/airing", (req, res) => proxyFetch(`/anime?sort=recently_added&status=Currently+Airing`, res));
app.get("/api/schedule", (req, res) => proxyFetch(`/schedule`, res));

// Stream proxy to avoid CORS on video
app.get("/api/stream", async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: "url required" });
  try {
    const r = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Referer": "https://animepahe.ru/",
        "Range": req.headers.range || ""
      }
    });
    res.status(r.status);
    const headers = ["content-type","content-length","content-range","accept-ranges"];
    headers.forEach(h => { if (r.headers.get(h)) res.setHeader(h, r.headers.get(h)); });
    r.body.pipe(res);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/health", (req, res) => res.json({ status: "ok", ts: Date.now() }));

app.listen(PORT, () => console.log(`Toast backend running on http://localhost:${PORT}`));