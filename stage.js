// Paints the picture and the windows on it, on the graphics card. Labels, lines and hands are drawn over it by marks.js.
import { RECT, TAKE_IN, WINDOW } from './shaders.js';
import { boxOf } from './panes.js';

export const LOOKS = [['same', 'Same'], ['manga', 'Manga'], ['wood', 'Woodblock'], ['letters', 'Letters'], ['late', 'A beat late'], ['endless', 'Endless']];
const CODE = Object.fromEntries(LOOKS.map(([k], i) => [k, i])), W = 1280, H = 768, STEP = 1000 / 30, LAG = 12;
/** Kana from the thinnest to the fullest, so a dark spot gets a thin letter and a bright one a full one. */
const KANA = ' ・ノヘイクレシソトハコワヤカモサオホネ聞窓';

export function createStage(canvas, { past: PAST = [480, 288, 45] } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const build = (vs, fs) => { const p = gl.createProgram(); for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'corner'); gl.linkProgram(p); const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); } return { p, at }; };
  const takeIn = build(RECT, TAKE_IN), win = build(RECT, WINDOW); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (min, mag = gl.LINEAR, kind = gl.TEXTURE_2D) => { const t = gl.createTexture(); gl.bindTexture(kind, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(kind, k, v); return t; };
  const raw = texture(gl.LINEAR), pic = texture(gl.LINEAR_MIPMAP_LINEAR); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, W, H); const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const past = texture(gl.LINEAR, gl.LINEAR, gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, ...PAST); const glyphs = texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, alphabet());
  const target = (tex) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return f; }, picF = target(pic), pastF = target(null); let whole = [], turn = 0, wide = 0, high = 0, layer = -1, kept = -1e9, filled = 0;
  const rect = (prog, box, flip = 1) => { gl.uniform4f(prog.at.rect, ...box); gl.uniform1f(prog.at.flip, flip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, ALL = [0, 0, 1, 1], bind = (unit, tex, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, tex); };
  function room(w, h) { if (w === wide && h === high) return; wide = canvas.width = w; high = canvas.height = h; for (const s of whole) { gl.deleteTexture(s.tex); gl.deleteFramebuffer(s.f); } gl.activeTexture(gl.TEXTURE7); whole = [0, 1].map(() => { const tex = texture(gl.LINEAR_MIPMAP_LINEAR); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h); return { tex, f: target(tex) }; }); }
  return {
    get size() { return [wide, high]; },
    /** `source`: { el, w, h, mirror, fresh }. `dots`: device pixels to a page pixel. */
    draw({ source, panes, w, h, dots = 1, now = 0, blank = false }) {
      room(w, h); const has = (k) => panes.some((p) => p.look === k);
      if (source.fresh) {
        bind(0, raw); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source.el); const want = W / H, is = source.w / source.h, cx = is > want ? (1 - want / is) / 2 : 0, cy = is < want ? (1 - is / want) / 2 : 0, crop = source.mirror ? [1 - cx, cy, cx, 1 - cy] : [cx, cy, 1 - cx, 1 - cy];
        gl.useProgram(takeIn.p); gl.uniform1i(takeIn.at.from, 0); gl.uniform4f(takeIn.at.crop, ...crop); gl.bindFramebuffer(gl.FRAMEBUFFER, picF); gl.viewport(0, 0, W, H); rect(takeIn, ALL); bind(0, pic); gl.generateMipmap(gl.TEXTURE_2D);
        if (now - kept >= STEP - 4) { kept = now; layer = (layer + 1) % PAST[2]; filled = Math.min(PAST[2], filled + 1); gl.bindFramebuffer(gl.FRAMEBUFFER, pastF); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, past, 0, layer); gl.viewport(0, 0, PAST[0], PAST[1]); gl.uniform4f(takeIn.at.crop, ...ALL); rect(takeIn, ALL); }
      }
      const now_ = whole[turn], before = whole[1 - turn]; turn = 1 - turn; bind(0, pic); bind(1, before.tex); if (has('endless')) gl.generateMipmap(gl.TEXTURE_2D); bind(2, glyphs); bind(3, past, gl.TEXTURE_2D_ARRAY);
      gl.bindFramebuffer(gl.FRAMEBUFFER, now_.f); gl.viewport(0, 0, w, h); gl.useProgram(win.p); const u = win.at; gl.uniform1i(u.pic, 0); gl.uniform1i(u.back, 1); gl.uniform1i(u.glyphs, 2); gl.uniform1i(u.past, 3); gl.uniform1f(u.px, dots); gl.uniform1f(u.count, KANA.length); gl.uniform1f(u.kana, blank ? 5.5 * dots : dots * Math.min(12.5, Math.max(8, w / dots / 92)));
      gl.uniform1i(u.look, 0); gl.uniform1f(u.edge, 0); gl.uniform2f(u.size, w, h); if (blank) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } else rect(win, ALL); let late = 0;
      for (const p of panes) { const snap = (v, n) => Math.round(v * n) / n, [l, t, r, b] = boxOf(p), box = [snap(l, w), snap(t, h), snap(r, w), snap(b, h)]; if (box[2] <= box[0] || box[3] <= box[1]) continue; gl.uniform1i(u.look, CODE[p.look] ?? 0); gl.uniform1f(u.edge, Math.max(1, Math.round(dots * 1.25))); gl.uniform2f(u.size, (box[2] - box[0]) * w, (box[3] - box[1]) * h); if (p.look === 'late') { late++; gl.uniform1f(u.layer, (layer - Math.min(filled - 1, late * LAG) % PAST[2] + PAST[2]) % PAST[2]); } rect(win, box); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(takeIn.p); bind(0, now_.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.uniform1i(takeIn.at.from, 0); gl.uniform4f(takeIn.at.crop, ...ALL); rect(takeIn, ALL, -1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    },
  };
}
function alphabet() { const s = 48, c = Object.assign(document.createElement('canvas'), { width: KANA.length * s, height: Math.round(s * 1.18) }), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.font = `700 ${s * 0.94}px "Mado", "Hiragino Maru Gothic ProN", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; [...KANA].forEach((k, i) => { x.save(); x.beginPath(); x.rect(i * s, 0, s, c.height); x.clip(); x.fillText(k, (i + 0.5) * s, c.height * 0.53); x.restore(); }); return c; }
