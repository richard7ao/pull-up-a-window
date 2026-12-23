// Films the picture as a tall video, 1080 by 1920 with the picture in the middle of the black, and keeps it on this device.
export const TALL = [1080, 1920], BAND = [0, 636, 1080, 648], LONGEST = 30, PATIENCE = 4000;
const KINDS = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
export const canFilm = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream && KINDS.some((k) => MediaRecorder.isTypeSupported(k));
/** The thin things on top, kept inside the picture: a hand that has left it takes its dots along. */
const inside = (x, marks) => { x.save(); x.translate(BAND[0], BAND[1]); x.beginPath(); x.rect(0, 0, BAND[2], BAND[3]); x.clip(); marks(x, BAND[2], BAND[3]); x.restore(); };
const sheet = () => { const c = Object.assign(document.createElement('canvas'), { width: TALL[0], height: TALL[1] }), x = c.getContext('2d', { alpha: false }); x.fillStyle = '#000'; x.fillRect(0, 0, ...TALL); x.imageSmoothingQuality = 'high'; return { c, x }; };
/** `frame()` is called after every picture on the page while it runs, and at least ten times a second. An empty file means the browser never finished it. `sound`: an audio stream to put with it, or nothing. */
export function startFilm({ picture, marks, sound }) {
  const { c, x } = sheet(), kind = KINDS.find((k) => MediaRecorder.isTypeSupported(k)), bits = []; let rec = null, from = 0, seen = 0, over; const done = new Promise((ok) => { over = ok; });
  const end = (stream) => { for (const t of stream?.getVideoTracks() ?? []) t.stop(); over(new File(bits, `pull-up-a-window.${kind.includes('mp4') ? 'mp4' : 'webm'}`, { type: kind.split(';')[0] })); };
  function begin() {
    const stream = c.captureStream(30); for (const t of sound?.getAudioTracks() ?? []) stream.addTrack(t);
    rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 12e6 }); rec.ondataavailable = (e) => e.data.size && bits.push(e.data); rec.onstop = () => end(stream); rec.start(500); from = performance.now();
  }
  // The recorder starts once pictures have been drawn, not before: a film that opens on black looks empty, and its first frame is its cover.
  return { get seconds() { return from ? (performance.now() - from) / 1000 : 0; }, frame() { x.drawImage(picture, ...BAND); inside(x, marks); if (++seen === 3) begin(); }, stop() { if (!rec) end(); else if (rec.state !== 'inactive') { rec.stop(); setTimeout(end, PATIENCE); } return done; } };
}
/** One tall picture of this moment. */
export function still({ picture, marks }, type = 'image/png', quality = 1) { const { c, x } = sheet(); x.drawImage(picture, ...BAND); inside(x, marks); return new Promise((ok) => c.toBlob((b) => ok(new File([b], 'pull-up-a-window.png', { type })), type, quality)); }
