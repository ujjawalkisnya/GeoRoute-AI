const MODEL = process.env.GEMINI_MODEL || "gemini-3.7-flash";
const MAX_ATTEMPTS = 3;

const placesSchema = {
  type: "object",
  properties: {
    places: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          area: { type: "string" },
          day: { type: "integer" },
        },
        required: ["name", "area", "day"],
      },
    },
  },
  required: ["places"],
};

let client = null;
function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    const e = new Error("GEMINI_API_KEY missing in server/.env");
    e.fatal = true;
    throw e;
  }
  if (!client) {
    const { GoogleGenAI } = require("@google/genai");
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

async function callGemini(prompt) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: placesSchema,
      temperature: 0.7,
    },
  });
  return response.text;
}

function buildPrompt(destination, days) {
  return (
    `You are a travel planner. Suggest real, well-known tourist places in ${destination} ` +
    `for a ${days}-day trip, 3 to 5 places per day, grouped by day number (1 to ${days}). ` +
    `Places on the same day should be close to each other. ` +
    `For each place give: name (official name), area (neighbourhood or city), day. ` +
    `Only include places that really exist. Reply with JSON only.`
  );
}

function parseJson(text) {
  const cleaned = String(text || "").replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}

function validatePlaces(data, days) {
  if (!data || !Array.isArray(data.places)) {
    throw new Error("places array missing");
  }
  const seen = new Set();
  const clean = [];
  for (const p of data.places) {
    if (!p || typeof p.name !== "string" || typeof p.area !== "string") continue;
    const name = p.name.trim();
    const area = p.area.trim();
    const day = Number(p.day);
    if (!name || !area) continue;
    if (!Number.isInteger(day) || day < 1 || day > days) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ name, area, day });
  }
  if (clean.length < 2) throw new Error("fewer than 2 valid places");
  return clean;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isRetryable(err) {
  if (err.fatal) return false;
  if (err.status === undefined) return true;
  return [429, 500, 502, 503, 504].includes(err.status);
}

async function suggestPlaces(destination, days, callFn = callGemini, delayMs = 1000) {
  const prompt = buildPrompt(destination, days);
  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const text = await callFn(prompt);
      return validatePlaces(parseJson(text), days);
    } catch (err) {
      lastErr = err;
      console.error(`Gemini attempt ${attempt} failed:`, err.message);
      if (!isRetryable(err) || attempt === MAX_ATTEMPTS) break;
      await sleep(delayMs * attempt);
    }
  }
  const e = new Error("Gemini failed: " + lastErr.message);
  e.fatal = lastErr.fatal;
  e.status = lastErr.status;
  throw e;
}

module.exports = { suggestPlaces };