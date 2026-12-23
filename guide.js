// For filming the reel, at ?guide=1 only: shows where and when the next window goes, and keeps the plain camera picture as a second film. It lies on its own layer above the page, so it's never in either film.
const NEXT = [ // second, hand, first corner, last corner, seconds it's pulled for, and what happens at the end
  [0.83, 'Right hand', .472, .171, .889, .639, 1.9, ''], [4.0, 'Left hand', .267, .315, .381, .519, .5, ''], [6.5, 'Right hand', .197, .718, .903, .796, 3, ''], [11.58, 'Right hand', .664, .231, .758, .384, .3, 'quick'], [15.95, 'Left hand', .133, .213, .161, .264, .2, 'very quick'], [17.76, 'Left hand', .281, .764, .486, 1, .4, 'pull it off the bottom'], [18.27, 'Right hand', .444, .315, .656, .556, .7, ''],
];
export const EARLY = 1, TAKE = 19;
export function createGuide(stage) {
  const el = document.createElement('div'); el.id = 'guide'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i class="box next"></i><b class="dot next"></b><i class="box"></i><b class="dot"></b><p></p>'; stage.append(el); const [box2, dot2, box, dot, word] = el.children, pc = (v) => `${(v * 100).toFixed(2)}%`;
  const lay = (box, dot, [, , x0, y0, x1, y1], k) => { Object.assign(box.style, { left: pc(x0), top: pc(y0), width: pc(x1 - x0), height: pc(y1 - y0) }); Object.assign(dot.style, { left: pc(x0 + (x1 - x0) * k), top: pc(y0 + (y1 - y0) * k) }); };
  return { /** s: seconds since the film started, or null when it isn't running. An outline stays up until its own pull is over; the one after it waits beside it, fainter and without words. */ show(s) {
    const [n, then] = s === null ? [] : NEXT.filter((w) => s >= w[0] - EARLY && s <= w[0] + w[6]); el.hidden = !n; if (!n) return; const [t, hand, x0, y0, , y1, long, how] = n, go = s >= t;
    lay(box, dot, n, Math.max(0, Math.min(1, (s - t) / long))); box2.hidden = dot2.hidden = !then; if (then) lay(box2, dot2, then, 0); el.classList.toggle('go', go); const text = go ? 'Pull' : `${hand}${how ? `, ${how}` : ''}`; if (word.textContent !== text) word.textContent = text; Object.assign(word.style, { left: pc(Math.min(.72, x0)), top: pc(y0 > .2 ? y0 - .1 : y1 + .02) });
  } };
}
/** The camera's own picture, turned as in a mirror and cut to the same shape, with nothing drawn on it. `draw(x, w, h)` paints one picture. */
export function startPlain(draw) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 768 }), x = c.getContext('2d', { alpha: false }), kind = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((k) => MediaRecorder.isTypeSupported(k)), bits = []; draw(x, 1280, 768);
  const stream = c.captureStream(30), rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 12e6 }), done = new Promise((ok) => { rec.onstop = () => { for (const t of stream.getTracks()) t.stop(); ok(new File(bits, `pull-up-a-window-plain.${kind.includes('mp4') ? 'mp4' : 'webm'}`, { type: kind.split(';')[0] })); }; }); rec.ondataavailable = (e) => e.data.size && bits.push(e.data); rec.start(500);
  return { frame() { draw(x, 1280, 768); }, stop() { if (rec.state !== 'inactive') rec.stop(); return done; } };
}
