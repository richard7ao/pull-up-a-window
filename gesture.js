// From the 21 points the tracker finds on a hand to one steady point and a pinch you can trust.
// Sizes are measured in palms, so it makes no difference how near you sit. The thresholds and the time a lost hand is waited for follow VYRA's published numbers (MIT).
export const CLOSE = 0.46, OPEN = 0.62, LOST = 350;
const THUMB = 4, INDEX = 8, RING = 16, WRIST = 0, KNUCKLES = [5, 9, 17], REWIND = 420, PARTING = 130, SURE = 125, HOLD = 30;

/** One Euro filter (Casiez, Roussel, Vogel 2012): a hand held still is smoothed hard, a moving one is followed closely. */
export function oneEuro({ still = 0.8, follow = 11, speed = 1.6, rest = 0.02 } = {}) {
  let x = null, v = 0, at = 0; const mix = (hz, dt) => 1 / (1 + 1 / (2 * Math.PI * hz * dt));
  return (raw, t) => {
    if (x === null) { x = raw; at = t; return { x, v: 0 }; } const dt = Math.max(0.001, (t - at) / 1000); at = t;
    v += (((raw - x) / dt) - v) * mix(speed, dt); x += (raw - x) * mix(still + follow * Math.max(0, Math.abs(v) - rest), dt); return { x, v };
  };
}

/** Finger and thumb can touch without a pinch: in a fist, where the fingertip lies on its own knuckle and the ring finger is curled in too, or beside a finger held out straight. Measured on 520 photos of hands. */
function isNoPinch(p, far, palm) { const tip = far(p[INDEX], p[KNUCKLES[0]]) / (palm || 1); return tip > 1.2 || (tip < 0.5 && far(p[RING], p[WRIST]) < palm * 1.6 && far(p[INDEX], p[WRIST]) < palm * 2); }

/** Follows hands from frame to frame. `aspect` is the picture's width over its height. Give it the hands found in a frame; it calls `tell` with open, pull, place and lost. */
export function createGestures({ aspect = 5 / 3, tell }) {
  const hands = new Map(); let made = 0; const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / aspect);
  const read = (p) => { const palm = Math.max(far(p[KNUCKLES[0]], p[KNUCKLES[2]]), far(p[WRIST], p[KNUCKLES[1]]) * 0.62); return { palm, mid: p[KNUCKLES[1]], gap: far(p[THUMB], p[INDEX]) / (palm || 1), not: isNoPinch(p, far, palm), thumb: p[THUMB], index: p[INDEX], x: (p[THUMB].x + p[INDEX].x) / 2, y: (p[THUMB].y + p[INDEX].y) / 2 }; };
  return {
    get hands() { return [...hands.values()].filter((h) => !h.lost); },
    frame(found, t) {
      // The tracker sometimes finds one hand twice: a second one on the same palm is not a hand. When two of ours could be the same hand, the one holding a window is.
      const seen = found.map(read).filter((s, i, all) => !all.slice(0, i).some((q) => far(q.mid, s.mid) < Math.max(q.palm, s.palm) * 0.7)), free = new Set(seen), pairs = [...hands.values()].flatMap((h) => seen.map((s) => ({ h, s, d: far(h.mid, s.mid) - (h.shut ? 0.03 : 0) }))).filter((q) => q.d < 0.24).sort((a, b) => a.d - b.d), taken = new Set();
      for (const { h, s } of pairs) if (!taken.has(h) && free.has(s)) { taken.add(h); free.delete(s); h.lost = 0; step(h, s, t); }
      for (const h of [...hands.values()]) if (!taken.has(h)) { h.lost ||= t; if (t - h.lost > LOST) { hands.delete(h.key); if (h.shut) gone(h); } }
      for (const s of free) { const h = { key: `hand-${++made}`, fx: oneEuro(), fy: oneEuro(), shut: false, trail: [], lost: 0 }; hands.set(h.key, h); step(h, s, t); }
    },
    /** The camera stopped: whatever a hand held is let go of. */
    end() { for (const h of hands.values()) if (h.shut) tell('lost', h.key, h.x, h.y); hands.clear(); },
  };
  /** Where the fingers last touched. */
  function touched(h) { return h.trail.findLast((q) => q.gap <= CLOSE + 0.05) ?? h.trail[0]; }
  function letGo(h) { const last = touched(h); h.shut = false; h.apart = 0; h.x = last.x; h.y = last.y; tell('pull', h.key, last.x, last.y); tell('place', h.key, last.x, last.y); }
  /** A hand that was already opening when it left meant to let go. */
  function gone(h) { if (h.apart) letGo(h); else tell('lost', h.key, h.x, h.y); }
  function step(h, s, t) {
    const x = h.fx(s.x, t), y = h.fy(s.y, t), pace = Math.min(1, Math.hypot(x.v, y.v) / 0.35);
    // A little ahead while the hand moves, so the corner sits on the fingers and not behind them; nothing extra when it's still.
    const lead = 0.028 * pace, now = { t, x: x.x + x.v * lead, y: y.x + y.v * lead, gap: s.gap }; Object.assign(h, { mid: s.mid, thumb: s.thumb, index: s.index, gap: s.gap });
    h.trail.push(now); while (h.trail.length > 1 && t - h.trail[0].t > REWIND) h.trail.shift();
    if (!h.shut) {
      h.x = now.x; h.y = now.y; const seen = [s.thumb, s.index].every((p) => p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.985); if (s.gap >= CLOSE || s.not || !seen) { h.closing = null; return; }
      // Two pictures running, or it was a glitch. The window still starts where the first one was.
      h.closing ??= now; if (t - h.closing.t < HOLD) return; h.shut = true; h.parting = h.apart = 0; tell('open', h.key, h.closing.x, h.closing.y); h.closing = null; tell('pull', h.key, now.x, now.y); return;
    }
    // The tracker misreads a picture now and then, so fingers count as parted only once they have stayed apart. Nothing is lost by waiting: the corner goes back to where they last touched.
    if (s.gap > OPEN) { h.apart ||= t; if (t - h.apart >= SURE) letGo(h); return; }
    h.apart = 0; if (s.gap > CLOSE + 0.07) { h.parting ||= t; if (t - h.parting < PARTING) return; } else h.parting = 0;
    h.x = now.x; h.y = now.y; tell('pull', h.key, now.x, now.y);
  }
}
