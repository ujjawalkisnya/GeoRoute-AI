require("dotenv").config();
const { geocodePlaces } = require("./geocode");
const { suggestPlaces } = require('./gemini');
const express = require('express');
const { runSolver } = require('./solverRunner');
const { planTrip } = require("./plan");
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/optimize', async (req, res) => {
  const { places } = req.body;

  if (!Array.isArray(places) || places.length < 2) {
    return res.status(400).json({ error: 'Kam se kam 2 places do' });
  }
  const valid = places.every(
    (p) => typeof p.lat === 'number' && typeof p.lon === 'number'
  );
  if (!valid) {
    return res.status(400).json({ error: 'Har place me number wale lat aur lon chahiye' });
  }

  try {
    const result = await runSolver(places);
    const route = result.order.map((i) => places[i]);
    res.json({ route, naiveKm: result.nnKm, optimizedKm: result.optKm });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/suggest', async (req, res) => {
  const { destination, days } = req.body || {};

  if (typeof destination !== 'string' || !destination.trim()) {
    return res.status(400).json({ error: 'Valid destination string chahiye' });
  }

  const numDays = Number(days);
  if (!Number.isInteger(numDays) || numDays < 1 || numDays > 15) {
    return res.status(400).json({ error: 'days 1 se 15 ke beech integer hona chahiye' });
  }

  try {
    const cleanDest = destination.trim();
    const places = await suggestPlaces(cleanDest, numDays);
    return res.json({ destination: cleanDest, days: numDays, places });
  } catch (err) {
    console.error(err.message);
    const code = err.fatal ? 500 : 502;
    return res.status(code).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.post("/api/places", async (req, res) => {
  const { destination, days } = req.body || {};

  if (typeof destination !== "string" || !destination.trim()) {
    return res.status(400).json({ error: "Valid destination string required" });
  }
  if (!Number.isInteger(days) || days < 1 || days > 14) {
    return res.status(400).json({ error: "days must be an integer between 1 and 14" });
  }

  try {
    const dest = destination.trim();
    const suggested = await suggestPlaces(dest, days);
    const placesList = Array.isArray(suggested) ? suggested : suggested?.places || [];
    const { center, valid, rejected } = await geocodePlaces(dest, placesList);

    return res.json({
      destination: dest,
      days,
      center,
      places: valid,
      rejected,
    });
  } catch (err) {
    console.error("POST /api/places failed:", err);
    const code = err.status === 404 ? 404 : 500;
    return res.status(code).json({ error: err.message || "Internal server error" });
  }
});
app.post("/api/plan", async (req, res) => {
  const { destination, days } = req.body || {};

  if (typeof destination !== "string" || !destination.trim() || destination.length > 100) {
    return res.status(400).json({ error: "destination must be a non-empty string (max 100 chars)" });
  }
  if (!Number.isInteger(days) || days < 1 || days > 7) {
    return res.status(400).json({ error: "days must be an integer between 1 and 7" });
  }

  try {
    const out = await planTrip(destination.trim(), days, {
      suggestPlaces,
      geocodePlaces,
      runSolver,
    });
    return res.json(out);
  } catch (err) {
    console.error("POST /api/plan failed:", err.message);
    const code = err.status === 404 ? 404 : err.fatal ? 500 : 502;
    return res.status(code).json({ error: err.message });
  }
});
app.listen(PORT, () => console.log(`Server chal raha hai: http://localhost:${PORT}`));