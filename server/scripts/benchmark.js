// Poore pipeline ko kai shehron par chalake numbers jama karta hai.
// Chalane ka tareeka (folder: server):
//   node scripts/benchmark.js
// Render par: $env:BASE_URL="https://TUMHARA-URL.onrender.com"; node scripts/benchmark.js
const fs = require("fs");
const path = require("path");

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";
const CITIES = (process.env.CITIES || "Jaipur,Udaipur,Goa,Manali,Varanasi,Agra")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const DAYS = Number(process.env.DAYS) || 2;
const PAUSE_MS = process.env.PAUSE_MS !== undefined ? Number(process.env.PAUSE_MS) : 3000;
const MIN_STOPS = 5; // itne ya zyada places wale din hi "asli optimization" maane jaate hain
const OUT_FILE = path.join(__dirname, "benchmark-results.json");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round1 = (x) => Math.round(x * 10) / 10;
const pct = (base, now) => (base > 0 ? round1(((base - now) / base) * 100) : null);

async function planOne(city) {
  const t0 = Date.now();
  const res = await fetch(`${BASE_URL}/api/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ destination: city, days: DAYS }),
    signal: AbortSignal.timeout(180000),
  });
  const data = await res.json().catch(() => null);
  const seconds = Math.round((Date.now() - t0) / 1000);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${(data && data.error) || "no body"}`);
  }
  return { data, seconds };
}

function summarize(city, data, seconds) {
  const days = data.plan.map((p) => ({
    day: p.day,
    stops: p.route.length,
    solved: p.randomKm !== undefined,
    randomKm: p.randomKm,
    nnKm: p.nnKm,
    optimizedKm: p.optimizedKm,
  }));
  return {
    city,
    seconds,
    suggested: data.suggestedCount,
    valid: data.validCount,
    rejected: data.rejected.map((r) => ({
      name: r.name,
      area: r.area,
      day: r.day,
      reason: r.reason,
    })),
    totals: data.totals,
    days,
  };
}

// minStops ya zyada places wale solved dino ka jod
function aggregate(rows, minStops) {
  let sumRandom = 0;
  let sumOpt = 0;
  let count = 0;
  for (const r of rows) {
    for (const d of r.days) {
      if (d.solved && d.stops >= minStops) {
        sumRandom += d.randomKm;
        sumOpt += d.optimizedKm;
        count++;
      }
    }
  }
  return {
    minStops,
    days: count,
    randomKm: Math.round(sumRandom * 1000) / 1000,
    optimizedKm: Math.round(sumOpt * 1000) / 1000,
    savedPct: pct(sumRandom, sumOpt),
  };
}

async function main() {
  console.log(`Server: ${BASE_URL} | shehar: ${CITIES.join(", ")} | days: ${DAYS}\n`);
  const rows = [];
  const failed = [];

  for (const city of CITIES) {
    process.stdout.write(`${city} ... `);
    try {
      const { data, seconds } = await planOne(city);
      rows.push(summarize(city, data, seconds));
      console.log(`ok (${seconds} sec)`);
    } catch (err) {
      failed.push({ city, error: err.message });
      console.log(`FAIL: ${err.message}`);
    }
    if (PAUSE_MS > 0) await sleep(PAUSE_MS);
  }

  console.log("\n--- Shehar-wise ---");
  console.table(
    rows.map((r) => ({
      city: r.city,
      "valid/suggested": `${r.valid}/${r.suggested}`,
      rejected: r.rejected.length,
      sec: r.seconds,
      randomKm: r.totals.randomKm,
      optimizedKm: r.totals.optimizedKm,
      "saved%": r.totals.savedVsRandomPct,
    }))
  );

  const all = aggregate(rows, 1);
  const big = aggregate(rows, MIN_STOPS);
  console.log("--- Jod ---");
  console.log(`Saare solved din (${all.days} din): saved ${all.savedPct}%`);
  console.log(`Sirf ${MIN_STOPS}+ places wale din (${big.days} din): saved ${big.savedPct}%`);

  const totalSuggested = rows.reduce((s, r) => s + r.suggested, 0);
  const totalRejected = rows.reduce((s, r) => s + r.rejected.length, 0);
  console.log(
    `Filter ne hataye: ${totalRejected} / ${totalSuggested} places (ye hallucination % NAHI hai, neeche wali list haath se check karo)`
  );

  console.log("\n--- Hataye gaye places (har ek ko Google Maps pe check karo) ---");
  for (const r of rows) {
    for (const x of r.rejected) {
      console.log(`${r.city} | ${x.name} (${x.area}) | ${x.reason}`);
    }
  }
  if (failed.length) {
    console.log("\n--- Fail hue shehar ---");
    failed.forEach((f) => console.log(`${f.city}: ${f.error}`));
  }

  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      { when: new Date().toISOString(), baseUrl: BASE_URL, days: DAYS, all, big, rows, failed },
      null,
      2
    )
  );
  console.log(`\nSaved: ${OUT_FILE}`);
}

if (require.main === module) {
  main();
}

module.exports = { summarize, aggregate };