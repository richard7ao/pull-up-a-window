// A plucked string when a window opens, higher up the picture for a higher note, and a wooden knock when it's let go. All made here; there are no recordings.
let ac = null, out = null, tape = null, off = false; const SCALE = [0, 1, 5, 7, 8, 12, 13, 17];
/** Browsers only let sound start from a press, so the first press wakes it. */
export function wake() { if (!ac && 'AudioContext' in window) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = off ? 0 : 0.5; out.connect(ac.destination); } ac?.resume?.(); }
export function mute() { off = !off; if (out) out.gain.setTargetAtTime(off ? 0 : 0.5, ac.currentTime, 0.02); return off; }
/** The page's own sound, to go with a film. The silent source keeps the track going: without it Safari's recorder waits for ever once an earlier note has ended. */
export function recordable() { if (!ac) return null; if (tape) out.disconnect(tape); tape = ac.createMediaStreamDestination(); out.connect(tape); const hush = ac.createConstantSource(); hush.offset.value = 0; hush.connect(tape); hush.start(); return tape.stream; }
export function pluck(y) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime, hz = 220 * 2 ** (SCALE[Math.round((1 - y) * (SCALE.length - 1))] / 12), n = Math.round(ac.sampleRate / hz), len = Math.round(ac.sampleRate * 1.3), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = n; i < len; i++) d[i] = (d[i - n] * 0.5 + d[Math.max(0, i - n - 1)] * 0.5) * 0.9965; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.setValueAtTime(0.4, t); g.gain.setTargetAtTime(0, t + 0.5, 0.25); s.connect(g).connect(out); s.start(t);
}
export function knock() { if (!ac || ac.state !== 'running') return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.07); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g).connect(out); o.start(t); o.stop(t + 0.14); }
