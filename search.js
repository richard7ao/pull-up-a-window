// Finding hands a long way off or in poor light. The tracker shrinks every picture to a stamp before it looks for a hand, so somebody across the room has none left.
// While it sees nothing we show it closer views in turn, and stay with the one that has a hand in it. A dark picture is brightened first. Places come back as shares of the whole picture.
const DARK = 0.34, BRIGHTEST = 5, EDGE = 0.13, NEAR = 0.075, SIDE = 640;

/** `detect(picture, t)` is the tracker: it gives each hand's 21 points, 0 to 1. */
export function createSearch(detect) {
  const board = document.createElement('canvas'), pen = board.getContext('2d', { alpha: false }), tiny = Object.assign(document.createElement('canvas'), { width: 24, height: 16 }), dab = tiny.getContext('2d', { willReadFrequently: true });
  let turn = 0, view = null, light = 1, metered = -1e9, empty = 0;
  const middle = (x, y, side, is) => { const h = side, w = side / is; return { x: Math.min(1 - w, Math.max(0, x - w / 2)), y: Math.min(1 - h, Math.max(0, y - h / 2)), w, h }; };
  /** The views, in the order they're tried: null is the whole picture. Hands are mostly in the middle. */
  const views = (is) => is < 1.05 ? [null, middle(0.5, 0.5, 0.6, is)] : [null, middle(0.5, 0.5, 1, is), null, middle(0, 0.5, 1, is), middle(1, 0.5, 1, is), middle(0.5, 0.5, 0.6, is)];
  function meter(pic, t) { if (t - metered < 700) return; metered = t; dab.drawImage(pic, 0, 0, 24, 16); const d = dab.getImageData(0, 0, 24, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; light = s / (d.length / 4) / 255; }
  function shown(pic, w, h) {
    const gain = light < DARK ? Math.min(BRIGHTEST, (DARK + 0.06) / Math.max(light, 0.02)) : 1; if (!view && gain === 1) return pic;
    const v = view ?? { x: 0, y: 0, w: 1, h: 1 }, W = v.w * w, H = v.h * h, k = Math.min(1, SIDE / Math.min(W, H)), a = Math.round(W * k), b = Math.round(H * k); if (board.width !== a || board.height !== b) { board.width = a; board.height = b; }
    const lay = () => pen.drawImage(pic, v.x * w, v.y * h, W, H, 0, 0, a, b); pen.globalCompositeOperation = 'copy'; pen.globalAlpha = 1; lay();
    pen.globalCompositeOperation = 'lighter'; for (let more = gain - 1; more > 0.02; more--) { pen.globalAlpha = Math.min(1, more); lay(); } pen.globalAlpha = 1; return board; // laid over itself: Safari has no filters here
  }
  return {
    look(pic, w, h, t) {
      meter(pic, t); const is = w / h, v = view, found = detect(shown(pic, w, h), t).map((p) => p.map((q) => v ? { x: v.x + q.x * v.w, y: v.y + q.y * v.h } : { x: q.x, y: q.y }));
      if (!found.length) { if (!v || ++empty > 1) { const all = views(is); turn = (turn + 1) % all.length; view = all[turn]; empty = 0; } return found; } empty = 0;
      if (v) { // keep the hand well inside the closer view; once it's near enough, the whole picture will do
        const mid = found.map((p) => p[9]), x = mid.reduce((s, q) => s + q.x, 0) / mid.length, y = mid.reduce((s, q) => s + q.y, 0) / mid.length, wide = Math.max(...found.map((p) => Math.hypot(p[5].x - p[17].x, (p[5].y - p[17].y) / is, (p[0].x - p[9].x) * 0.62, (p[0].y - p[9].y) * 0.62 / is)));
        const out = mid.some((q) => (v.x > 0 && q.x < v.x + v.w * EDGE) || (v.x + v.w < 0.999 && q.x > v.x + v.w * (1 - EDGE)) || (v.y > 0 && q.y < v.y + v.h * EDGE) || (v.y + v.h < 0.999 && q.y > v.y + v.h * (1 - EDGE)));
        if (wide > NEAR) { view = null; turn = 0; } else if (out) view = middle(x, y, 1, is < 1.05 ? 1.05 : is);
      }
      return found;
    },
  };
}
