const BASE = "/api";

async function apiFetch(path) {
  const r = await fetch(BASE + path);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export const api = {
  home: () => apiFetch("/home"),
  search: q => apiFetch(`/search?q=${encodeURIComponent(q)}`),
  anime: id => apiFetch(`/anime/${id}`),
  episodes: (id, page = 1) => apiFetch(`/anime/${id}/episodes?page=${page}`),
  episode: (id, audio = "sub") => apiFetch(`/episode/${id}?audio=${audio}`),
  trending: () => apiFetch("/trending"),
  latest: () => apiFetch("/latest"),
  airing: () => apiFetch("/airing"),
  schedule: () => apiFetch("/schedule"),
  streamUrl: url => `${BASE}/stream?url=${encodeURIComponent(url)}`,
};

export function extractList(data) {
  if (!data) return [];
  const d = data.data || data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d.results)) return d.results;
  if (Array.isArray(d.anime)) return d.anime;
  if (Array.isArray(d.data)) return d.data;
  if (Array.isArray(d.trending)) return d.trending;
  if (Array.isArray(d.episodes)) return d.episodes;
  return [];
}

export function getImage(item) {
  return item?.cover || item?.image || item?.poster || item?.thumbnail || "";
}

export function fmt(s) {
  if (!s || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}