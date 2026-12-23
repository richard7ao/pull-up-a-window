// The mouse, a finger (or several) and the keys do what a pinch does: press, pull, let go.
import { boxOf } from './panes.js';
const CORNERS = [['tl', 0, 1], ['tr', 2, 1], ['bl', 0, 3], ['br', 2, 3]];
/** The corner of a placed window under a point, the newest window first. */
export function cornerAt(panes, x, y, w, h, reach) { for (const p of [...panes].reverse()) { const b = boxOf(p); for (const [k, i, j] of CORNERS) if (Math.hypot((b[i] - x) * w, (b[j] - y) * h) <= reach) return { id: p.id, corner: k }; } return null; }

export function pullable(el, { panes, look, before, opened, placed, tapped }) {
  const at = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r.width, r.height]; }, reach = (e) => (e.pointerType === 'mouse' ? 12 : 24), down = new Map();
  el.addEventListener('pointerdown', (e) => { if (e.button) return; const [x, y, w, h] = at(e), key = `p${e.pointerId}`; e.preventDefault(); el.focus?.({ preventScroll: true }); before(); el.setPointerCapture(e.pointerId); const c = cornerAt(panes.placed, x, y, w, h, reach(e)); down.set(key, { x, y, far: 0 }); if (c) panes.take(key, c.id, c.corner); else { panes.open(key, x, y, look()); opened(x, y); } });
  el.addEventListener('pointermove', (e) => { const key = `p${e.pointerId}`, d = down.get(key), [x, y, w, h] = at(e); if (!d) { if (e.pointerType === 'mouse') { const c = cornerAt(panes.placed, x, y, w, h, 12); el.style.cursor = c ? (c.corner === 'tl' || c.corner === 'br' ? 'nwse-resize' : 'nesw-resize') : ''; } return; } d.far = Math.max(d.far, Math.hypot((x - d.x) * w, (y - d.y) * h)); panes.pull(key, x, y); });
  el.addEventListener('pointerup', (e) => { const key = `p${e.pointerId}`, d = down.get(key); if (!d) return; down.delete(key); const [x, y] = at(e); if (d.far < 5) { panes.drop(key); tapped(x, y); } else placed(panes.place(key)); });
  el.addEventListener('pointercancel', (e) => { const key = `p${e.pointerId}`; if (down.delete(key)) panes.drop(key); });
}

/** One focusable stand-in for each placed window: Tab reaches it, the arrows move it, Shift and the arrows stretch it, Delete closes it. */
export function reachable(list, { panes, names, say }) {
  const step = 0.02; list.addEventListener('keydown', (e) => {
    const id = +e.target.dataset.id, p = panes.placed.find((q) => q.id === id); if (!p) return; const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) { e.preventDefault(); const [l, t, r, b] = boxOf(p); if (e.shiftKey) panes.set(id, [l, t, r + d[0], b + d[1]]); else { const dx = Math.min(1 - r, Math.max(-l, d[0])), dy = Math.min(1 - b, Math.max(-t, d[1])); panes.set(id, [l + dx, t + dy, r + dx, b + dy]); } } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const n = panes.placed.indexOf(p); panes.close(id); say(`Window ${n + 1} closed.`); (list.children[Math.min(n, list.children.length - 1)] ?? list.parentElement).focus?.(); }
  });
  /** Matches the stand-ins to the windows without rebuilding them, so the one in use keeps the focus. */
  return function follow() {
    const have = new Map([...list.children].map((n) => [+n.dataset.id, n]));
    panes.placed.forEach((p, i) => { let n = have.get(p.id); if (!n) { n = Object.assign(document.createElement('button'), { type: 'button', className: 'stand' }); n.dataset.id = p.id; } have.delete(p.id); if (list.children[i] !== n) list.insertBefore(n, list.children[i] ?? null); const [l, t, r, b] = boxOf(p); n.style.cssText = `left:${l * 100}%;top:${t * 100}%;width:${(r - l) * 100}%;height:${(b - t) * 100}%`; n.setAttribute('aria-label', `Window ${i + 1}, ${names[p.look]}, ${Math.round((r - l) * 100)} by ${Math.round((b - t) * 100)} percent. Arrows move it, Shift and arrows stretch it, Delete closes it.`); }); for (const n of have.values()) n.remove();
  };
}
