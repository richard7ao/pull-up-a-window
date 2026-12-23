// The camera and the tracker that finds hands in it. The tracker and its model are files in vendor/, and the page's own rules (the policy in index.html) stop anything here from talking to any other computer.
import { createSearch } from './search.js';
const HERE = new URL('vendor/', import.meta.url).href;
const PARTS = [['vision_wasm_internal.wasm', 11153617], ['hand_landmarker.task', 7819105]]; let parcel = null;
/** Fetches the tracker's two big files once. `progress(share)` runs from 0 to 1. */
function fetchParts(progress) {
  const all = PARTS.reduce((n, [, size]) => n + size, 0); let got = 0;
  const one = async ([name]) => { const r = await fetch(HERE + name); if (!r.ok) throw Error(`${name}: ${r.status}`); const bits = [], from = r.body.getReader(); for (;;) { const { done, value } = await from.read(); if (done) break; bits.push(value); got += value.length; parcel?.tell(Math.min(1, got / all)); } return new Blob(bits, { type: 'application/wasm' }); };
  if (!parcel) { parcel = { tell: progress }; parcel.files = Promise.all(PARTS.map(one)); parcel.files.catch(() => { parcel = null; }); } else { parcel.tell = progress; parcel.files.then(() => progress(1), () => {}); }
  return parcel.files;
}
/** Asks for the camera, and fetches the tracker while you decide. `found(hands, t)` is called for every new picture; x runs as in a mirror. */
export async function openCamera({ aspect, found, ready, blind, progress = () => {} }) {
  const files = fetchParts(progress); files.catch(() => {});
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 768 }, frameRate: { ideal: 60 } } });
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream }); let tracker = null, search = null, open = true, last = 0; await video.play();
  const me = { video, fresh: true, get size() { return [video.videoWidth, video.videoHeight]; }, stop() { open = false; for (const t of stream.getTracks()) t.stop(); video.srcObject = null; tracker?.close(); tracker = null; } };
  const next = () => { if (!open) return; if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(look); else requestAnimationFrame(look); };
  function look() {
    if (!open) return; me.fresh = true; if (tracker && !document.hidden) { const t = Math.max(last + 1, performance.now()); last = t; try { const [w, h] = me.size, want = aspect, is = w / h, cx = is > want ? (1 - want / is) / 2 : 0, cy = is < want ? (1 - is / want) / 2 : 0; found(search.look(video, w, h, t).map((p) => p.map((q) => ({ x: 1 - (q.x - cx) / (1 - 2 * cx), y: (q.y - cy) / (1 - 2 * cy) }))), t); } catch (e) { console.warn('One picture skipped:', e.message); } }
    next();
  }
  next(); stream.getVideoTracks()[0].addEventListener('ended', () => open && blind('ended'));
  load(files).then((t) => { if (open) { tracker = t; search = createSearch((pic, at) => t.detectForVideo(pic, at).landmarks); ready(); } else t.close(); }).catch((e) => { console.warn('No hand tracking here:', e.message); if (open) blind('tracker'); });
  return me;
}
async function load(parts) {
  const [wasm, model] = await parts, bytes = new Uint8Array(await model.arrayBuffer()), wasmAt = URL.createObjectURL(wasm);
  const { HandLandmarker } = await import('./vendor/vision_bundle.mjs'), files = { wasmLoaderPath: `${HERE}vision_wasm_internal.js`, wasmBinaryPath: wasmAt };
  const make = (delegate) => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: bytes.slice(), delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5 });
  try { return await make('GPU').catch(() => make('CPU')); } finally { URL.revokeObjectURL(wasmAt); }
}
/** Why the camera didn't open, in words somebody can act on. */
export const why = (e) => ({ NotAllowedError: 'Your browser is keeping the camera shut for this page. Allow it by the address bar, then press the button again.', NotFoundError: 'I can’t find a camera on this device. You can still drag on the picture.', NotReadableError: 'Something else is using the camera. Close it, then press the button again.', OverconstrainedError: 'This camera can’t do it. You can still drag on the picture.' }[e?.name] ?? 'The camera didn’t open. You can still drag on the picture.');
