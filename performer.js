// The painted visitor: a room, a body, and two arms that are cut-outs swung from the elbow, the way a manga is made to move. Each arm is hung by the spot where finger meets thumb, so that spot is always exactly where the window's corner is.
import { at } from './take.js';
const W = 1280, H = 768, HERE = new URL('art/', import.meta.url).href;
// Where things are in each painting, in its own pixels. `pin`: finger on thumb. `elbow`: the far end of the sleeve. `finger` and `thumb`: the two tips. `faces`: where each changed face lies on the body.
export const PARTS = {
  arm: { size: 0.63, open: { src: 'arm-open.webp', pin: [408, 330], elbow: [489, 1650], finger: [399, 105], thumb: [230, 309] }, shut: { src: 'arm-shut.webp', pin: [408, 338], elbow: [401, 1650], finger: [428, 358], thumb: [404, 330] } },
  body: { x: 0.36, size: 0.79, top: 0.145 },
  faces: { glad: [335.8, 197.6, 230.2, 223.4], right: [335.8, 208.2, 228.7, 198.5], left: [335.8, 209, 228.7, 206], talk: [335.8, 208.2, 228.7, 212.1], blink: [335.8, 205.9, 228.7, 203.8] },
};
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = HERE + src; });

export async function createPerformer() {
  const [room, body, open, shut, ...faces] = await Promise.all(['room.webp', 'body.webp', PARTS.arm.open.src, PARTS.arm.shut.src, ...Object.keys(PARTS.faces).map((f) => `face-${f}.webp`)].map(load)), face = Object.fromEntries(Object.keys(PARTS.faces).map((f, i) => [f, faces[i]])), arms = { open, shut };
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d', { alpha: false }); let hands = [];
  function arm(h, side, drift) {
    if (h.does === 'away' || h.y > 1.32) return null; const pose = h.does === 'open' || h.does === 'lost' ? 'open' : 'shut', pic = arms[pose], part = PARTS.arm[pose], turn = side === 'left' ? -1 : 1; if (!pic) return null;
    // The elbow stays low and near the body's side; the hand is wherever the take says.
    const k = PARTS.arm.size, x = h.x * W, y = h.y * H, ex = (side === 'right' ? 0.76 + 0.42 * (h.x - 0.72) : 0.13 + 0.34 * (h.x - 0.15)) * W + 26, ey = 1.28 * H, rest = Math.atan2((part.elbow[0] - part.pin[0]) * turn, part.elbow[1] - part.pin[1]), want = Math.atan2(ex - x, ey - y), lean = Math.max(-0.5, Math.min(0.5, rest - want)) * 0.72 + drift;
    c.save(); c.translate(x, y); c.rotate(lean); c.scale(turn * k, k); c.drawImage(pic, -part.pin[0], -part.pin[1]); c.restore();
    const tip = ([px, py]) => { const a = (px - part.pin[0]) * turn * k, b = (py - part.pin[1]) * k; return { x: (x + a * Math.cos(lean) - b * Math.sin(lean)) / W, y: (y + a * Math.sin(lean) + b * Math.cos(lean)) / H }; };
    return { key: `cast-${side}`, x: h.x, y: h.y, shut: pose === 'shut', index: tip(part.finger), thumb: tip(part.thumb) };
  }
  return {
    canvas, size: [W, H], get hands() { return hands; }, get painted() { return !!(room && body && open && shut); },
    /** Paints the moment `t`. `idle`: no take, he just sits there and watches (x, y). */
    paint(t, { idle = null } = {}) {
      const m = at(t), s = m.s, lean = idle ? idle.lean : m.lean, breath = Math.sin(s * 1.7) * 0.004; if (room) c.drawImage(room, -lean * 26 - 14, -8, W + 28, H + 16); else { c.fillStyle = '#2b3140'; c.fillRect(0, 0, W, H); }
      const blink = (s * 0.83) % 3.1 < 0.09 || (s > 7.4 && s < 7.5), mood = idle ? idle.face : m.face, show = blink && mood !== 'glad' ? 'blink' : mood;
      if (body) { const k = PARTS.body.size, bw = body.naturalWidth, bh = body.naturalHeight; c.save(); c.translate((PARTS.body.x + lean) * W, PARTS.body.top * H + bh * k); c.rotate(lean * 0.3); c.scale(k, k * (1 + breath)); c.drawImage(body, -bw / 2, -bh); if (face[show]) { const [x, y, w, h] = PARTS.faces[show]; c.drawImage(face[show], x - bw / 2, y - bh, w, h); } c.restore(); }
      const prev = at(Math.max(0, s - 1 / 12)), drift = (a, b) => (a.does === 'away' || b.does === 'away' ? 0 : Math.max(-0.16, Math.min(0.16, (a.x - b.x) * 0.9)));
      hands = idle ? [] : [arm(m.left, 'left', drift(m.left, prev.left)), arm(m.right, 'right', drift(m.right, prev.right))].filter(Boolean); return m;
    },
  };
}
