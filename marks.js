// The thin things on top: a number over each window, a line from each to the one before it, and the finger and thumb of every hand.
import { boxOf } from './panes.js';
const two = (n) => String(n).padStart(2, '0'), place = (v) => v.toFixed(2);
/** Where the line from this box's middle towards a point leaves the box, or nothing when the point is inside it. */
function leaves([l, t, r, b], x, y) { const cx = (l + r) / 2, cy = (t + b) / 2, dx = x - cx, dy = y - cy, s = Math.min((r - l) / 2 / (Math.abs(dx) || 1e-9), (b - t) / 2 / (Math.abs(dy) || 1e-9)); return s < 1 ? [cx + dx * s, cy + dy * s] : null; }
const middle = ([l, t, r, b]) => [(l + r) / 2, (t + b) / 2];

/** `k`: how many of the canvas's pixels make one page pixel. */
export function drawMarks(c, { panes, hands, w, h, k }) {
  const boxes = panes.map(boxOf), thin = Math.max(1, k); c.beginPath();
  for (let i = 1; i < boxes.length; i++) { const from = leaves(boxes[i - 1], ...middle(boxes[i])), to = leaves(boxes[i], ...middle(boxes[i - 1])); if (from && to) { c.moveTo(from[0] * w, from[1] * h); c.lineTo(to[0] * w, to[1] * h); } }
  // A dark edge under every white line, or it's lost where a window is as white as paper.
  const line = () => { c.lineWidth = thin * 3; c.strokeStyle = 'rgba(0,0,0,.28)'; c.stroke(); c.lineWidth = thin; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); }; line();
  const size = Math.max(9 * k, w * 0.0088); c.font = `500 ${size}px Mado, sans-serif`; c.textBaseline = 'alphabetic';
  boxes.forEach(([l, t], i) => { const words = `${two(i + 1)}  ${place(l)} ${place(t)}`, long = c.measureText(words).width, high = size * 1.5, y = t * h > high + 2 * k ? t * h - high : t * h + 2 * k, x = Math.min(l * w, w - long - size); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x, y, long + size * 0.8, high); c.fillStyle = '#fff'; c.fillText(words, x + size * 0.4, y + size * 1.08); });
  for (const p of hands) {
    const [ax, ay, bx, by, mx, my] = [p.index.x * w, p.index.y * h, p.thumb.x * w, p.thumb.y * h, p.x * w, p.y * h], dot = (x, y, r, full = true) => { c.beginPath(); c.arc(x, y, r * k, 0, 7); if (full) c.fill(); else c.stroke(); };
    c.globalAlpha = 0.9; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); line(); dot(ax, ay, 2.4); dot(bx, by, 2.4); dot(mx, my, p.shut ? 3 : 4.5, p.shut); c.globalAlpha = 1;
  }
}
