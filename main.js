// The page: the painted visitor until somebody turns their own camera on, and one set of windows that hands, fingers, the mouse and the keys all pull open.
import { createPanes } from './panes.js';
import { createStage, LOOKS } from './stage.js';
import { drawMarks } from './marks.js';
import { createGestures } from './gesture.js';
import { createPerformer } from './performer.js';
import { perform, LENGTH, REST, at } from './take.js';
import { cornerAt, pullable, reachable } from './pointer.js';
import { openCamera, why } from './hands.js';
import { canFilm, startFilm, still, LONGEST } from './film.js';
const coach = new URLSearchParams(location.search).has('guide') ? await import('./guide.js') : null; // only for filming the reel
import { createChoices } from './choices.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, names = Object.fromEntries(LOOKS), ASPECT = 5 / 3;
if (location.pathname.includes('/worlds/')) { $('home').hidden = false; document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '../kit/shoji.css' })); import('../kit/shoji.js').then((m) => m.arrive()).catch(() => {}); }
await Promise.all(['700 20px Mado', '800 40px "Mado Title"'].map((f) => document.fonts.load(f, 'aあ窓'))).catch(() => {});

const picture = $('picture'), marks = $('marks'), over = marks.getContext('2d'), stage = createStage(picture), cast = await createPerformer(), say = (t) => { if ($('say').textContent !== t) $('say').textContent = t; };
let fed = 0, on = 'cast', mine = false, camera = null, tracked = [], paused = calm, clock = calm ? 17.2 : 0, round = 0, film = null, dirty = true, last = 0, idle = { lean: 0, face: 'calm' }, taught = false;

// ---- the windows
const panes = createPanes(() => { dirty = true; follow(); $('undo').disabled = !panes.canUndo; $('clear').disabled = !panes.all.length; }), choices = createChoices({ holder: $('choices'), canvas: $('samples') }), follow = reachable($('stands'), { panes, names, say }), MIX = LOOKS.map(([k]) => k); let dealt = 0;
const nextLook = () => (choices.value === 'mix' ? MIX[dealt++ % MIX.length] : choices.value);
/** Open, pull, place and lost, whoever they come from. */
const tell = (by) => (kind, key, x, y) => { dirty = true;
  if (kind === 'open') { const c = by === 'hand' && cornerAt(panes.placed, x, y, 1, 1 / ASPECT, 0.03); if (c) panes.take(key, c.id, c.corner); else panes.open(key, x, y, by === 'cast' ? (round % 2 ? MIX[(panes.all.length + 1) % MIX.length] : 'same') : nextLook()); if (by !== 'cast') sound.pluck(y); }
  else if (kind === 'pull') panes.pull(key, x, y);
  else if (kind === 'place') { const p = panes.place(key); if (p && by !== 'cast') { sound.knock(); learnt(); } }
  // A hand that drops out of the bottom has given up; one that leaves by a side has pulled the window to the edge.
  else if (by === 'hand' && y < 0.9 && (x < 0.06 || x > 0.94 || y < 0.06)) panes.place(key); else panes.drop(key); };
const act = perform(tell('cast')), gestures = createGestures({ aspect: ASPECT, tell: tell('hand') });
function learnt() { if (taught) return; taught = true; $('hint').hidden = true; say(on === 'camera' ? 'That’s it. Pinch a corner to stretch one. Undo takes the last one back.' : 'Tap a window to change what’s in it. Drag a corner to stretch it.'); }
/** Somebody wants to pull windows themselves: the painted visitor stops, sits back and watches. */
function yours() { sound.wake(); if (on !== 'cast' || mine) return; mine = true; panes.reset(); $('pause').hidden = true; dirty = true; }
const watch = (x) => { const eyes = x < 0.32 ? 'left' : x > 0.52 ? 'right' : 'calm'; idle = { lean: (x - 0.5) * 0.05, face: calm ? eyes : 'glad', then: eyes, until: performance.now() + 620 }; };

pullable(picture, { panes, look: nextLook, before: yours, opened(x, y) { sound.pluck(y); watch(x); }, placed(p) { if (p) { sound.knock(); watch((p.ax + p.x) / 2); learnt(); } }, tapped(x, y) { const p = panes.under(x, y); if (p) { panes.fill(p.id, MIX[(MIX.indexOf(p.look) + 1) % MIX.length]); say(`Window ${panes.placed.findIndex((q) => q.id === p.id) + 1}: ${names[panes.placed.find((q) => q.id === p.id).look]}.`); sound.knock(); } } });
addEventListener('keydown', (e) => {
  if (e.target.closest?.('dialog, input, textarea') && e.key !== 'n') return; const k = e.key.toLowerCase();
  if (k === 'n' && !e.metaKey && !e.ctrlKey) { yours(); const i = panes.placed.length % 6, x = 0.1 + (i % 3) * 0.28, y = 0.14 + (i > 2 ? 0.4 : 0); panes.open('key', x, y, nextLook()); panes.pull('key', x + 0.24, y + 0.3); panes.place('key'); sound.pluck(y); taught = true; say(`Window ${panes.placed.length} opened. Arrows move it, Shift and arrows stretch it, Delete closes it.`); $('stands').lastElementChild?.focus(); }
  else if ((k === 'z' && (e.metaKey || e.ctrlKey)) || k === 'u') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
});
picture.addEventListener('focus', () => { if (picture.matches(':focus-visible')) say('Press N for a new window. U takes the last one back.'); });
/** Steps back or forward, and says what that did: on screen it's obvious, in a screen reader it isn't. */
function turnBack(turn, can, none) {
  if (!can) return say(none); const was = panes.placed; turn(); const is = panes.placed, back = is.filter((p) => !was.some((q) => q.id === p.id)), gone = was.filter((p) => !is.some((q) => q.id === p.id));
  say(back.length > 1 ? 'They’re back.' : back.length ? `Window ${is.indexOf(back[0]) + 1} is back.` : gone.length > 1 ? 'All closed again.' : gone.length ? `Window ${was.indexOf(gone[0]) + 1} is gone.` : 'It’s how it was before.');
}
function undo() { turnBack(panes.undo, panes.canUndo, 'Nothing to undo.'); } function redo() { turnBack(panes.redo, panes.canRedo, 'Nothing to redo.'); }
$('undo').onclick = undo; $('clear').onclick = () => { panes.clear(); say('All closed. Undo brings them back.'); };
$('hush').onclick = () => { sound.wake(); const off = sound.mute(); $('hush').setAttribute('aria-pressed', off); $('hush').textContent = off ? 'Sound on' : 'Mute'; };
const pausing = () => { $('pause').textContent = paused ? 'Play' : 'Pause'; $('pause').setAttribute('aria-pressed', paused); }; $('pause').onclick = () => { paused = !paused; if (!paused && calm && clock > 17) { clock = 0; act.back(); panes.reset(); } pausing(); };

// ---- the camera
$('camera').onclick = async () => {
  sound.wake(); if (camera) return shutCamera(); $('camera').disabled = true; say('Say yes to the camera and you’re in the picture.'); let live = false, here = false; const wait = (share) => { $('wait').hidden = !live || here; $('wait').style.setProperty('--got', share); $('wait').firstElementChild.textContent = share < 1 ? `Getting the hand tracker, ${Math.round(share * 100)}%. Dragging works already.` : 'Waking the hand tracker. Dragging works already.'; }; let got = 0;
  try { camera = await openCamera({ aspect: ASPECT, found(list, t) { gestures.frame(list, t); tracked = gestures.hands; dirty = true; }, progress(share) { got = share; wait(got); }, ready() { here = true; $('wait').hidden = true; say('Touch finger and thumb together, pull, and let go.'); $('hint').hidden = false; }, blind(reason) { if (reason === 'ended') { shutCamera(); say('The camera stopped.'); } else { here = true; $('wait').hidden = true; } if (reason !== 'ended') say('I can’t follow hands in this browser. Drag on the picture instead.'); } }); } catch (e) { $('camera').disabled = false; say(why(e)); return; }
  on = document.body.dataset.on = 'camera'; mine = true; taught = false; panes.reset(); $('camera').disabled = false; $('camera').textContent = 'Stop the camera'; $('pause').hidden = true; live = true; wait(got); if (!here) say('There you are. Drag on the picture until the hand tracker’s ready.'); dirty = true;
};
function shutCamera() { camera?.stop(); camera = null; $('hint').hidden = $('wait').hidden = true; gestures.end(); tracked = []; on = document.body.dataset.on = 'cast'; mine = false; clock = calm ? 17.2 : 0; round = 0; act.back(); panes.reset(); $('camera').textContent = 'Use my camera'; $('pause').hidden = false; say(REST_WORDS); dirty = true; if (calm) settle(); }
addEventListener('pagehide', () => camera?.stop());

// ---- the film
/** Same text node, changed only when the words do: Safari drops a click when the text under the pointer is swapped between press and release. */
const label = (t) => { const n = $('film').firstChild; if (n.data !== t) n.data = t; };
const paintMarks = (c, w, h) => drawMarks(c, { panes: panes.all, hands: on === 'camera' ? tracked : mine ? [] : cast.hands, w, h, k: w / 900 });
const guide = coach?.createGuide($('stage')); let plain = null;
/** The camera as a mirror, cut to the picture's shape. */
const mirror = (c, w, h) => { const v = camera?.video; if (!v?.videoWidth) return; const is = v.videoWidth / v.videoHeight, want = w / h, sw = is > want ? v.videoHeight * want : v.videoWidth, sh = is > want ? v.videoHeight : v.videoWidth / want; c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, w, h); c.restore(); };
$('film').hidden = !canFilm(); $('film').onclick = async () => {
  sound.wake(); if (film) return finish(); if ($('film').disabled) return; $('film').disabled = true; $('count').hidden = false; if (coach) panes.clear(); // a take for the reel starts with none open
  for (const n of [3, 2, 1]) { $('count').textContent = n; await new Promise((r) => setTimeout(r, 800)); } $('count').hidden = true; $('film').disabled = false; if (coach) panes.clear(); film = startFilm({ picture, marks: paintMarks, sound: sound.recordable() }); if (coach && camera) plain = coach.startPlain(mirror); document.body.dataset.filming = '1'; dirty = true; say('Filming.');
};
async function finish() { const f = film; film = null; delete document.body.dataset.filming; label('Film it'); guide?.show(null); const other = plain && await plain.stop(); plain = null; const file = await f.stop(); if (!file.size) return say('That film didn’t save. Film it again.'); const url = URL.createObjectURL(file); $('reel').src = url; Object.assign($('save'), { href: url, download: file.name }); $('share').hidden = !navigator.canShare?.({ files: [file] }); $('share').onclick = () => navigator.share({ files: [file], title: 'Pull up a window' }).catch(() => {}); $('made').showModal(); $('made').onclose = () => { $('reel').removeAttribute('src'); $('reel').load(); URL.revokeObjectURL(url); }; document.getElementById('plain')?.remove(); if (other?.size) { const a = Object.assign(document.createElement('a'), { id: 'plain', href: URL.createObjectURL(other), download: other.name, textContent: 'Save the plain one' }); $('save').after(a); $('save').onclick = () => setTimeout(() => a.click(), 400); } else $('save').onclick = null; say('Your film is ready.'); }
$('bin').onclick = () => $('made').close(); $('again').onclick = () => { $('made').close(); $('film').click(); };

// ---- every picture
const REST_WORDS = 'He’s painted. You needn’t be: turn your camera on, or drag on the picture.';
function size() { const r = $('stage').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d); if (marks.width !== w || marks.height !== h) { marks.width = w; marks.height = h; dirty = true; } return [w, h, d]; }
/** Runs the take up to a moment without showing it, for a still page. */
function settle() { act.back(); panes.reset(); for (let s = 0; s <= clock; s += 1 / 24) act.to(s); }
/** Paints this moment: the picture and its windows, then the thin things over them. */
function show(now, fresh) {
  const [w, h, d] = size(), source = on === 'cast' ? { el: cast.canvas, w: cast.size[0], h: cast.size[1], fresh } : { el: camera.video, w: camera.size[0], h: camera.size[1], mirror: true, fresh }; if (!source.w) return;
  stage.draw({ source, panes: panes.all, w, h, dots: d, now }); over.clearRect(0, 0, w, h); drawMarks(over, { panes: panes.all, hands: on === 'camera' ? tracked : mine ? [] : cast.hands, w, h, k: d }); choices.draw(source, now);
}
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; let fresh = false; if (idle.until && now > idle.until) { idle = { lean: idle.lean, face: idle.then }; dirty = true; }
  if (on === 'cast') { const was = at(clock).s; if (!mine && !paused) { clock += dt; if (clock > LENGTH + REST) { clock = 0; round++; act.back(); panes.reset(); } act.to(Math.min(clock, LENGTH)); } else if (mine && !calm) clock = (clock + dt) % 600; if (at(clock).s !== was || dirty) { cast.paint(mine ? clock : Math.min(clock, LENGTH + REST), { idle: mine ? idle : null }); fresh = true; } } else if (camera?.fresh) { camera.fresh = false; fresh = true; }
  if ((fresh || dirty) && !document.hidden) { dirty = false; show(now, fresh); fed = now; film?.frame(); plain?.frame(); } else if (film && now - fed > 100) { fed = now; film.frame(); }
  if (film) { const s = Math.floor(film.seconds); label(`Stop, 0:${String(s).padStart(2, '0')}`); guide?.show(film.seconds || null); if (film.seconds >= LONGEST) finish(); }
  requestAnimationFrame(tick);
}
if (!stage) { document.body.insertAdjacentHTML('beforeend', '<p class="sorry">This browser can’t draw the windows: it needs WebGL 2.</p>'); } else {
  pausing(); say(REST_WORDS); if (calm) settle(); follow(); $('undo').disabled = $('clear').disabled = true; new ResizeObserver(() => { dirty = true; }).observe($('stage')); requestAnimationFrame((t) => { last = t; tick(t); }); document.body.dataset.ready = '1';
}
if (location.search.includes('debug')) window.__w = { panes, stage, gestures, cast, seek(t, n = 0) { paused = true; clock = t; round = n; act.back(); panes.reset(); for (let s = 0; s <= t; s += 1 / 24) act.to(s); dirty = true; }, get state() { return { on, mine, clock, tracked, camera, filming: !!film }; }, start(n = 0) { paused = false; clock = 0; round = n; act.back(); panes.reset(); }, still: (...as) => { show(last, false); return still({ picture, marks: paintMarks }, ...as); }, tell: tell('hand') };
