const fs = require("fs");
const path = require("path");

const USER_AGENT =
  process.env.NOMINATIM_USER_AGENT || "GeoRoute-AI/1.0 (student project)";
const GAP_MS = Number(process.env.GEOCODE_GAP_MS) || 1100;
const MAX_KM_FROM_CENTER = 60;
const CACHE_FILE =
  process.env.GEOCODE_CACHE_FILE || path.join(__dirname, "geocode-cache.json");

let fetchFn = (...args) => fetch(...args);
function _setFetch(f) {
  fetchFn = f;
}

// ---------- cache ----------
let cache = new Map();
try {
  cache = new Map(Object.entries(JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"))));
} catch {
  // file nahi hai ya kharab hai -> khaali cache se start
}

function saveCache() {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(Object.fromEntries(cache)));
  } catch (err) {
    console.error("cache save failed:", err.message);
  }
}

// ---------- 1 request / second queue ----------
let queue = Promise.resolve();
let lastCall = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function enqueue(task) {
  const run = queue.then(async () => {
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await task();
    } finally {
      lastCall = Date.now();
    }
  });
  queue = run.catch(() => {});
  return run;
}

// ---------- Nominatim call ----------
async function geocodeOne(query, box = null) {
  const key = query.trim().toLowerCase() + (box ? "|" + box : "");
  if (!query || !query.trim()) return null;
  if (cache.has(key)) return cache.get(key);

  const result = await enqueue(async () => {
    const url =
      "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" +
      encodeURIComponent(query) +
      (box ? `&viewbox=${box}&bounded=1` : "");
    const res = await fetchFn(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;
    const lat = Number(data[0].lat);
    const lon = Number(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return { lat, lon, displayName: data[0].display_name };
  });

  cache.set(key, result);
  saveCache();
  return result;
}

// ---------- distance ----------
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// ---------- hallucination filter ----------
const GENERIC = /\b(lake|palace|temple|fort|haveli|garden|gardens|ghat|mandir|museum)\b/gi;

async function findPlace(center, destination, p) {
  const d = 0.4; // destination ke aaju-baaju ~45 km ka dabba
  const box = `${center.lon - d},${center.lat + d},${center.lon + d},${center.lat - d}`;
  const simple = p.name.replace(GENERIC, "").replace(/\s+/g, " ").trim();

  // [query, viewbox] - specific se general
  const attempts = [
    [`${p.name}, ${p.area}`, null],
    [`${p.name}, ${destination}`, null],
    [p.name, box],
  ];
  if (simple && simple.toLowerCase() !== p.name.toLowerCase()) {
    attempts.push([simple, box]);
  }

  let reason = "not found on OpenStreetMap";
  for (const [q, b] of attempts) {
    const hit = await geocodeOne(q, b);
    if (!hit) continue;
    const km = haversineKm(center.lat, center.lon, hit.lat, hit.lon);
    if (km <= MAX_KM_FROM_CENTER) return { hit };
    reason = `too far from destination (${Math.round(km)} km)`;
  }
  return { reason };
}

async function geocodePlaces(destination, places) {
  const center = await geocodeOne(destination);
  if (!center) {
    const e = new Error(`Destination not found: ${destination}`);
    e.status = 404;
    throw e;
  }

  const valid = [];
  const rejected = [];
  for (const p of places) {
    try {
      const { hit, reason } = await findPlace(center, destination, p);
      if (hit) valid.push({ ...p, lat: hit.lat, lon: hit.lon });
      else rejected.push({ ...p, reason });
    } catch (err) {
      rejected.push({ ...p, reason: "geocode error: " + err.message });
    }
  }
  return { center: { lat: center.lat, lon: center.lon }, valid, rejected };
}

module.exports = { geocodePlaces, geocodeOne, haversineKm, _setFetch };