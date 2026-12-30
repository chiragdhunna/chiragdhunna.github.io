import { ROUTE } from "../Vice/route.js";

// The page as a city: the top of the page and the five sections are stops on
// one highway. Map units are 1000 x 600.
export const MAP = { width: 1000, height: 600 };

const PLACES = {
  hero: [118, 452],
  about: [248, 262],
  stack: [418, 172],
  projects: [578, 336],
  certs: [724, 178],
  contact: [872, 372],
};

export const STOPS = [
  { id: "hero", zone: "Start line", note: "Home" },
  ...ROUTE,
].map((stop) => ({ ...stop, x: PLACES[stop.id][0], y: PLACES[stop.id][1] }));

export const LAST_STOP = STOPS.length - 1;

// Each leg is a cubic Bezier that leaves one stop in the direction it arrived.
const LEGS = STOPS.slice(0, -1).map((from, i) => {
  const to = STOPS[i + 1];
  const before = STOPS[i - 1] || from;
  const after = STOPS[i + 2] || to;
  return [
    [from.x, from.y],
    [from.x + (to.x - before.x) / 6, from.y + (to.y - before.y) / 6],
    [to.x - (after.x - from.x) / 6, to.y - (after.y - from.y) / 6],
    [to.x, to.y],
  ];
});

export const ROAD_PATH = LEGS.reduce(
  (path, [, a, b, end]) => `${path} C${a.join(" ")} ${b.join(" ")} ${end.join(" ")}`,
  `M${LEGS[0][0].join(" ")}`,
);

/** Position on the highway: 0 is the start line, 1 the first section, and so on. */
export function pointAt(progress) {
  const p = Math.max(0, Math.min(LAST_STOP, Number(progress) || 0));
  const leg = Math.min(LEGS.length - 1, Math.floor(p));
  const t = p - leg;
  const u = 1 - t;
  const [a, b, c, d] = LEGS[leg];
  const at = (i) =>
    u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
  const slope = (i) =>
    3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return {
    x: at(0),
    y: at(1),
    // Degrees clockwise from "up", like a compass.
    heading: (Math.atan2(slope(0), -slope(1)) * 180) / Math.PI,
  };
}

/** How far along the highway a scroll position is, given where each stop starts. */
export function progressAt(y, tops) {
  if (!tops.length || y <= tops[0]) return 0;
  for (let i = 1; i < tops.length; i += 1) {
    if (y < tops[i]) {
      const length = tops[i] - tops[i - 1];
      return i - 1 + (length > 0 ? (y - tops[i - 1]) / length : 0);
    }
  }
  return tops.length - 1;
}
