const { haversineKm } = require("./geocode");

// ---------- helpers ----------
function pathKm(points, closed = false) {
  let total = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    total += haversineKm(points[i].lat, points[i].lon, points[i + 1].lat, points[i + 1].lon);
  }
  if (closed && points.length > 1) {
    const a = points[points.length - 1];
    const b = points[0];
    total += haversineKm(a.lat, a.lon, b.lat, b.lon);
  }
  return total;
}

// Seeded random: har baar same numbers aate hain (resume number reproducible)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Random order ki average length. Pehla point fix (solver bhi index 0 se start karta hai)
function randomBaselineKm(points, closed, runs = 200, seed = 42) {
  if (points.length < 3) return pathKm(points, closed);
  const rand = mulberry32(seed);
  let sum = 0;
  for (let r = 0; r < runs; r++) {
    const rest = points.slice(1);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    sum += pathKm([points[0], ...rest], closed);
  }
  return sum / runs;
}

const round = (x) => Math.round(x * 1000) / 1000;
const pct = (base, now) => (base > 0 ? Math.round(((base - now) / base) * 1000) / 10 : null);

// ---------- ek din ka route ----------
async function solveDay(dayPlaces, runSolver) {
  if (dayPlaces.length < 2) {
    return { route: dayPlaces, skipped: "need at least 2 valid places for a route" };
  }
  const result = await runSolver(dayPlaces);
  const route = result.order.map((i) => dayPlaces[i]);

  // Solver ki length path (open) hai ya tour (wapas start) - JS se check karke pata lagate hain
  const open = pathKm(route, false);
  const closed = pathKm(route, true);
  const closedMetric = Math.abs(closed - result.optKm) < Math.abs(open - result.optKm);

  const randomKm = randomBaselineKm(dayPlaces, closedMetric);
  return {
    route,
    metric: closedMetric ? "tour" : "path",
    randomKm: round(randomKm),
    nnKm: round(result.nnKm),
    optimizedKm: round(result.optKm),
    savedVsRandomPct: pct(randomKm, result.optKm),
  };
}

// ---------- poora pipeline ----------
async function planTrip(destination, days, deps) {
  const { suggestPlaces, geocodePlaces, runSolver } = deps;

  const suggested = await suggestPlaces(destination, days);
  const { center, valid, rejected } = await geocodePlaces(destination, suggested);

  const dayPlans = [];
  let totalRandom = 0;
  let totalOpt = 0;
  for (let d = 1; d <= days; d++) {
    const dayPlaces = valid.filter((p) => p.day === d);
    try {
      const plan = await solveDay(dayPlaces, runSolver);
      dayPlans.push({ day: d, ...plan });
      if (plan.randomKm !== undefined) {
        totalRandom += plan.randomKm;
        totalOpt += plan.optimizedKm;
      }
    } catch (err) {
      // ek din fail hua to baaki din bachte hain
      dayPlans.push({ day: d, route: dayPlaces, error: "solver failed: " + err.message });
    }
  }

  return {
    destination,
    days,
    center,
    suggestedCount: suggested.length,
    validCount: valid.length,
    rejected,
    plan: dayPlans,
    totals: {
      randomKm: round(totalRandom),
      optimizedKm: round(totalOpt),
      savedVsRandomPct: pct(totalRandom, totalOpt),
    },
  };
}

module.exports = { planTrip, pathKm, randomBaselineKm };