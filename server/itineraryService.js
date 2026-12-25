const crypto = require("crypto");

const MAX_DAYS = 7;
const MAX_STOPS_PER_DAY = 15;
const SHARE_ID_RE = /^[A-Za-z0-9_-]{8,32}$/;

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const str = (x, max) => (typeof x === "string" ? x.trim().slice(0, max) : "");

// Random, anumaan se bahar ki chhoti id (12 akshar) - share link ke liye
function newShareId() {
  return crypto.randomBytes(9).toString("base64url");
}

function isValidShareId(id) {
  return typeof id === "string" && SHARE_ID_RE.test(id);
}

function cleanPlace(p, day) {
  if (!p || typeof p !== "object") throw new Error("route me galat place hai");
  const name = str(p.name, 200);
  if (!name) throw new Error("har place ka naam chahiye");
  if (!isNum(p.lat) || !isNum(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) {
    throw new Error(`"${name}" ke lat/lon galat hain`);
  }
  return {
    name,
    area: str(p.area, 200),
    day,
    // GeoJSON me order [lon, lat] hota hai (Leaflet ke [lat, lon] se ulta)
    location: { type: "Point", coordinates: [p.lon, p.lat] },
  };
}

// Client se aaye data me se sirf jaane-pehchane fields rakhta hai
function buildItineraryDoc(input) {
  if (!input || typeof input !== "object") throw new Error("body chahiye");

  const destination = str(input.destination, 100);
  if (!destination) throw new Error("destination chahiye");
  if (!Number.isInteger(input.days) || input.days < 1 || input.days > MAX_DAYS) {
    throw new Error(`days 1 se ${MAX_DAYS} ke beech integer hona chahiye`);
  }
  if (!input.center || !isNum(input.center.lat) || !isNum(input.center.lon)) {
    throw new Error("center ke lat/lon chahiye");
  }
  if (!Array.isArray(input.plan) || input.plan.length === 0 || input.plan.length > MAX_DAYS) {
    throw new Error("plan array chahiye");
  }

  let totalStops = 0;
  const days = input.plan.map((d) => {
    if (!d || !Number.isInteger(d.day) || d.day < 1 || d.day > MAX_DAYS) {
      throw new Error("har din ka sahi number chahiye");
    }
    if (!Array.isArray(d.route) || d.route.length > MAX_STOPS_PER_DAY) {
      throw new Error(`din ${d.day}: route array chahiye (max ${MAX_STOPS_PER_DAY} places)`);
    }
    const out = { day: d.day, route: d.route.map((p) => cleanPlace(p, d.day)) };
    totalStops += out.route.length;
    for (const k of ["randomKm", "nnKm", "optimizedKm"]) {
      if (isNum(d[k]) && d[k] >= 0) out[k] = d[k];
    }
    if (d.metric === "tour" || d.metric === "path") out.metric = d.metric;
    if (typeof d.skipped === "string") out.skipped = str(d.skipped, 200);
    return out;
  });
  if (totalStops === 0) throw new Error("kam se kam ek place chahiye");

  const t = input.totals && typeof input.totals === "object" ? input.totals : {};
  const totals = {};
  for (const k of ["randomKm", "optimizedKm", "savedVsRandomPct"]) {
    if (isNum(t[k])) totals[k] = t[k];
  }

  return {
    destination,
    daysCount: input.days,
    center: { lat: input.center.lat, lon: input.center.lon },
    suggestedCount: Number.isInteger(input.suggestedCount) ? input.suggestedCount : undefined,
    validCount: Number.isInteger(input.validCount) ? input.validCount : undefined,
    days,
    totals,
  };
}

// DB ke document ko wapas wahi shape do jo /api/plan deta hai
function toApiShape(doc) {
  return {
    shareId: doc.shareId,
    destination: doc.destination,
    days: doc.daysCount,
    center: doc.center,
    createdAt: doc.createdAt,
    suggestedCount: doc.suggestedCount,
    validCount: doc.validCount,
    plan: doc.days.map((d) => ({
      day: d.day,
      metric: d.metric,
      randomKm: d.randomKm,
      nnKm: d.nnKm,
      optimizedKm: d.optimizedKm,
      skipped: d.skipped,
      route: d.route.map((p) => ({
        name: p.name,
        area: p.area,
        day: p.day,
        lat: p.location.coordinates[1],
        lon: p.location.coordinates[0],
      })),
    })),
    totals: doc.totals,
  };
}

module.exports = { buildItineraryDoc, toApiShape, newShareId, isValidShareId };