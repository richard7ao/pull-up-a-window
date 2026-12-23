// What the next window will have in it: a row of small live pictures, one for each kind, drawn by one canvas that lies behind the buttons.
import { createStage, LOOKS } from './stage.js';
const ALL = [...LOOKS, ['mix', 'A mix']];
export function createChoices({ holder, canvas }) {
  holder.innerHTML = ALL.map(([k, name], i) => `<label><input type="radio" name="look" value="${k}"${i ? '' : ' checked'}><span class="hole"></span><span class="name">${name}</span></label>`).join(''); const small = createStage(canvas, { past: [160, 96, 24] }), holes = [...holder.querySelectorAll('.hole')]; let last = -1e9;
  return {
    get value() { return holder.querySelector('input:checked').value; },
    draw(source, now) {
      if (!small || now - last < 110) return; last = now; const r = canvas.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
      const panes = holes.flatMap((n, i) => { const q = n.getBoundingClientRect(), l = (q.left - r.left) / r.width, t = (q.top - r.top) / r.height, b = [l, t, l + q.width / r.width, t + q.height / r.height], one = (look, x0, y0, x1, y1) => ({ look, ax: b[0] + (b[2] - b[0]) * x0, ay: b[1] + (b[3] - b[1]) * y0, x: b[0] + (b[2] - b[0]) * x1, y: b[1] + (b[3] - b[1]) * y1 }); return ALL[i][0] === 'mix' ? [one('same', 0, 0, 1, 1), one('manga', 0.08, 0.12, 0.46, 0.5), one('wood', 0.5, 0.3, 0.92, 0.66), one('letters', 0.18, 0.58, 0.56, 0.9)] : ALL[i][0] === 'endless' ? [one('same', 0, 0, 1, 1), one('same', 0.16, 0.16, 0.92, 0.92), one('same', 0.28, 0.28, 0.86, 0.86), one('same', 0.37, 0.37, 0.81, 0.81), one('same', 0.44, 0.44, 0.77, 0.77)] : [one(ALL[i][0], 0, 0, 1, 1)]; });
      small.draw({ source: { ...source, fresh: true }, panes, w, h, dots: Math.max(1, d * 0.5), now, blank: true });
    },
  };
}
