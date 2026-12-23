// The windows on the picture: pulled open, placed, taken back. Every number is a fraction of the picture, so nothing here knows about pixels.
/** Smaller than this and it was a slip of the hand. A flat strip is fine: only the longer side has to be long. */
export const LEAST = [0.01, 0.014, 0.024];
const clamp = (v) => Math.min(1, Math.max(0, v));
/** The box between two corners, whichever way it was pulled. */
export const boxOf = (p) => [Math.min(p.ax, p.x), Math.min(p.ay, p.y), Math.max(p.ax, p.x), Math.max(p.ay, p.y)];
const big = (p) => { const [l, t, r, b] = boxOf(p); return r - l >= LEAST[0] && b - t >= LEAST[1] && Math.max(r - l, b - t) >= LEAST[2]; };

export function createPanes(changed = () => {}) {
  let placed = [], made = 0; const held = new Map(), past = [], future = [];
  const keep = (next) => { past.push(placed); placed = next; future.length = 0; changed(); };
  return {
    /** Everything on show, oldest first. The ones still in a hand carry `held`. */
    get all() { return [...placed.filter((p) => ![...held.values()].some((h) => h.id === p.id)), ...held.values()].sort((a, b) => a.id - b.id); },
    get placed() { return placed; }, get busy() { return held.size > 0; }, get canUndo() { return past.length > 0; }, get canRedo() { return future.length > 0; },
    /** A hand, a finger or the mouse (`key`) starts a window here. */
    open(key, x, y, look) { held.set(key, { id: ++made, ax: clamp(x), ay: clamp(y), x: clamp(x), y: clamp(y), look, held: true }); },
    /** Picks a corner of a placed window up again; the corner across from it stays. */
    take(key, id, corner) { const p = placed.find((q) => q.id === id); if (!p) return false; const [l, t, r, b] = boxOf(p), right = corner[1] === 'r', low = corner[0] === 'b'; held.set(key, { ...p, ax: right ? l : r, ay: low ? t : b, x: right ? r : l, y: low ? b : t, held: true }); return true; },
    pull(key, x, y) { const p = held.get(key); if (p) { p.x = clamp(x); p.y = clamp(y); } },
    /** Let go: it stays where it is, unless it never became a window. One that was open and is pushed shut again is closed. */
    place(key) { const p = held.get(key), rest = placed.filter((q) => q.id !== p?.id); held.delete(key); if (!p) return null; if (!big(p)) { if (rest.length < placed.length) keep(rest); else changed(); return null; } const { held: _, ...pane } = p; keep([...rest, pane].sort((a, b) => a.id - b.id)); return pane; },
    /** The hand went missing: what it held goes back to how it was. */
    drop(key) { if (held.delete(key)) changed(); },
    /** Moves or stretches a placed one, for the arrow keys. */
    set(id, box) { const p = placed.find((q) => q.id === id), next = p && { ...p, ax: clamp(box[0]), ay: clamp(box[1]), x: clamp(box[2]), y: clamp(box[3]) }; if (next && big(next)) keep(placed.map((q) => (q.id === id ? next : q))); },
    /** Puts something else in a window. */
    fill(id, look) { if (placed.some((q) => q.id === id)) keep(placed.map((q) => (q.id === id ? { ...q, look } : q))); },
    /** The newest window under a point. */
    under(x, y) { return placed.findLast((p) => { const [l, t, r, b] = boxOf(p); return x >= l && x <= r && y >= t && y <= b; }) ?? null; },
    close(id) { if (placed.some((q) => q.id === id)) keep(placed.filter((q) => q.id !== id)); },
    clear() { held.clear(); if (placed.length) keep([]); else changed(); },
    undo() { if (past.length) { future.push(placed); placed = past.pop(); changed(); } },
    redo() { if (future.length) { past.push(placed); placed = future.pop(); changed(); } },
    /** Forgets everything, history too: the next visitor starts clean. */
    reset() { held.clear(); placed = []; past.length = future.length = 0; changed(); },
  };
}
