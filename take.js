// What the painted visitor does when no camera is on: nineteen seconds, twenty-four pictures a second. Where and when each window opens follows the reel this page started from.
export const LENGTH = 18.92, REST = 2.2, FPS = 24;
// One line for each hand: [second, x, y, what it does]. "shut" is finger on thumb and opens a window there; "open" lets go; "away" is out of the picture; "lost" is a hand that leaves with a window still in it.
const RIGHT = [
  [-0.6, 0.62, 1.25, 'away'], [0, 0.5, 0.2, 'open'], [0.55, 0.478, 0.18, 'open'], [0.83, 0.472, 0.171, 'shut'], [1.17, 0.55, 0.35], [1.67, 0.74, 0.5], [2.33, 0.83, 0.59], [2.75, 0.889, 0.639, 'open'], [3.0, 0.93, 0.75, 'open'], [3.5, 0.98, 1.3, 'away'],
  [5.2, 0.42, 1.3, 'away'], [5.8, 0.22, 0.76, 'open'], [6.2, 0.198, 0.722, 'open'], [6.5, 0.197, 0.718, 'shut'], [6.67, 0.308, 0.768], [7.4, 0.52, 0.77], [8.3, 0.825, 0.772], [9.5, 0.903, 0.796, 'open'], [9.9, 0.9, 0.62, 'open'], [10.6, 0.82, 0.4, 'open'], [11.3, 0.67, 0.235, 'open'], [11.58, 0.664, 0.231, 'shut'], [11.85, 0.758, 0.384, 'open'],
  [12.5, 0.8, 0.36, 'open'], [13.6, 0.88, 0.3, 'open'], [15.2, 0.86, 0.42, 'open'], [17.3, 0.88, 0.36, 'open'], [17.9, 0.7, 0.3, 'open'], [18.15, 0.46, 0.31, 'open'], [18.27, 0.444, 0.315, 'shut'], [18.9, 0.656, 0.556, 'open'], [20.2, 0.74, 0.62, 'open'], [21.1, 0.8, 1.3, 'away'],
];
const LEFT = [
  [3.1, 0.12, 1.3, 'away'], [3.6, 0.22, 0.34, 'open'], [3.85, 0.262, 0.31, 'open'], [4.0, 0.267, 0.315, 'shut'], [4.46, 0.381, 0.519, 'open'], [4.9, 0.24, 1.25, 'away'],
  [9.3, 0.1, 1.3, 'away'], [10.0, 0.14, 0.62, 'open'], [11.3, 0.17, 0.5, 'open'], [12.6, 0.12, 0.62, 'open'], [13.8, 0.09, 0.44, 'open'], [15.4, 0.1, 0.24, 'open'], [15.95, 0.133, 0.213, 'shut'], [16.15, 0.161, 0.264, 'open'], [17.2, 0.12, 0.42, 'open'],
  [17.6, 0.28, 0.75, 'open'], [17.76, 0.281, 0.764, 'shut'], [17.88, 0.486, 1], [18.25, 0.44, 1.3, 'lost'], [19.4, 0.3, 1.3, 'away'],
];
// How far he leans to see round his own windows, and what his face is doing: [second, lean, face].
const BODY = [[0, 0, 'calm'], [0.9, 0.01, 'right'], [2.4, 0.08, 'right'], [3.2, 0.13, 'calm'], [4.0, 0.09, 'left'], [5.2, 0.02, 'calm'], [6.4, -0.02, 'left'], [8.0, 0.06, 'right'], [9.6, -0.02, 'calm'], [10.6, -0.09, 'calm'], [11.6, -0.09, 'right'], [12.6, -0.05, 'calm'], [14.0, 0.0, 'talk'], [14.9, 0.0, 'calm'], [16.0, 0.02, 'left'], [17.6, -0.06, 'glad'], [LENGTH + REST, -0.05, 'glad']];

/** A curve through the points that never swings past them (Fritsch and Carlson), so a hand stops where it should. */
function between(a, b, before, after, k, i) { const h = b[0] - a[0] || 1e-6, slope = (p, q, r) => { if (!p || !r) return 0; const s = (q[i] - p[i]) / (q[0] - p[0]), u = (r[i] - q[i]) / (r[0] - q[0]); return s * u <= 0 ? 0 : (2 * s * u) / (s + u); }, m = slope(before, a, b) * h, n = slope(a, b, after) * h, q = k * k, c = q * k; return (2 * c - 3 * q + 1) * a[i] + (c - 2 * q + k) * m + (3 * q - 2 * c) * b[i] + (c - q) * n; }
function along(line, t) {
  if (t < line[0][0] || t > line.at(-1)[0]) return { x: 0, y: 1.4, does: 'away' }; let i = line.findIndex((p) => p[0] > t) - 1; if (i < 0) i = line.length - 2; const a = line[i], b = line[i + 1], k = Math.min(1, (t - a[0]) / (b[0] - a[0]));
  let j = i; while (j >= 0 && !line[j][3]) j--; return { x: between(a, b, line[i - 1], line[i + 2], k, 1), y: between(a, b, line[i - 1], line[i + 2], k, 2), does: line[j][3], from: line[j] };
}
/** The whole performance at one moment. */
export function at(t) { const s = Math.floor(t * FPS + 1e-6) / FPS; let i = BODY.findLastIndex((b) => b[0] <= s); i = Math.max(0, i); const a = BODY[i], b = BODY[i + 1] ?? a, k = b === a ? 0 : (s - a[0]) / (b[0] - a[0]), e = k * k * (3 - 2 * k); return { s, right: along(RIGHT, s), left: along(LEFT, s), lean: a[1] + (b[1] - a[1]) * e, face: a[2] }; }

/** Plays the take into the windows, through the same open, pull, place and lost a real hand uses. */
export function perform(tell) {
  const had = { left: 'away', right: 'away' }; let last = -1;
  return { back() { had.left = had.right = 'away'; last = -1; }, to(t) { const now = at(t); if (now.s === last) return now; last = now.s; for (const side of ['right', 'left']) { const h = now[side], was = had[side], key = `cast-${side}`; if (h.does === 'shut') { if (was !== 'shut') tell('open', key, h.from[1], h.from[2]); tell('pull', key, h.x, h.y); } else if (was === 'shut') { if (h.does === 'lost') tell('lost', key, h.x, h.y); else { tell('pull', key, h.from[1], h.from[2]); tell('place', key, h.from[1], h.from[2]); } } had[side] = h.does; } return now; } };
}
