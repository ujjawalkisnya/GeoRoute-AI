// Map ke liye data taiyar karne wale pure functions (React ya Leaflet se alag)
export const DAY_COLORS = [
  "#1976d2", "#d32f2f", "#2e7d32", "#f57c00", "#7b1fa2", "#00838f", "#5d4037",
];

export function dayColor(day) {
  return DAY_COLORS[(day - 1) % DAY_COLORS.length];
}

export function buildLayers(plan, selectedDay = "all") {
  return plan
    .filter((d) => Array.isArray(d.route) && d.route.length > 0)
    .filter((d) => selectedDay === "all" || d.day === selectedDay)
    .map((d) => {
      const points = d.route.map((p, i) => ({
        name: p.name,
        area: p.area,
        lat: p.lat,
        lon: p.lon,
        num: i + 1,
      }));
      const line = points.map((p) => [p.lat, p.lon]);
      // Solver "tour" naapta hai, isliye last se wapas first tak ki dashed line bhi
      const closing =
        d.metric === "tour" && line.length > 2 ? [line[line.length - 1], line[0]] : null;
      return { day: d.day, color: dayColor(d.day), points, line, closing };
    });
}

export function allLatLngs(layers) {
  return layers.flatMap((l) => l.line);
}
// Same din dobara click ho to "all" par wapas, warna us din ko chuno
export function toggleDay(current, day) {
  return current === day ? "all" : day;
}