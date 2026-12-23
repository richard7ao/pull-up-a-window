// The drawing itself. In every texture here v = 0 is the top of the picture.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
`;
/** A rectangle in fractions of the target: left, top, right, bottom. */
export const RECT = `${HEAD}
uniform vec4 rect; uniform float flip; in vec2 corner; out vec2 uv;
void main() { uv = corner; vec2 p = mix(rect.xy, rect.zw, corner) * 2. - 1.; gl_Position = vec4(p.x, p.y * flip, 0., 1.); }`;

/** The camera or the painted room, cropped to the picture's shape and turned round like a mirror. */
export const TAKE_IN = `${HEAD}
uniform sampler2D from; uniform vec4 crop; in vec2 uv; out vec4 o;
void main() { o = vec4(texture(from, mix(crop.xy, crop.zw, uv)).rgb, 1.); }`;

export const WINDOW = `${HEAD}
uniform sampler2D pic, back, glyphs; uniform sampler2DArray past;
uniform int look; uniform vec2 size; uniform float edge, layer, px, count, kana; in vec2 uv; out vec4 o;
const vec3 GREY = vec3(.299, .587, .114);
float L(vec3 c) { return dot(c, GREY); }
/** How much to brighten a dim room, from the average of the whole picture. */
float gain() { return clamp(.46 / (L(textureLod(pic, vec2(.5), 11.).rgb) + .03), .85, 2.6); }
/** Which size of the picture matches this window, so small windows are drawn cleanly and not sampled at random. */
float lod() { vec2 k = vec2(textureSize(pic, 0)) / size; return max(0., .5 * log2(k.x * k.y)); }
/** Less than nothing where a dark line runs: the middle against its surroundings, measured in the window's own pixels, so the pen is as thick in a small window as in a large one. */
float pen(vec2 p, float pull) {
  float l = lod(), near = 0., far = 0.; vec2 d = px / size;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7853982 + .2; vec2 v = vec2(cos(a), sin(a)); near += L(textureLod(pic, p + v * d * .85 * pull, l).rgb); far += L(textureLod(pic, p + v * d * 2.7 * pull, l + .6).rgb); }
  near = near / 8. * .7 + L(textureLod(pic, p, l).rgb) * .3; far /= 8.; return (near - far) / (far + .06);
}
vec3 manga(vec2 p) {
  vec2 at = p * size / px; float v = clamp(L(textureLod(pic, p, lod() + 1.2).rgb) * gain(), 0., 1.), l = pen(p, 1.);
  float ink = smoothstep(-.035, -.13, l), k = 1.;
  // Screentone: dots at 45 degrees that grow as it gets darker, then solid black.
  vec2 q = mat2(.7071, -.7071, .7071, .7071) * at / 3.1; float r = sqrt(clamp((.60 - v) * 1.05, 0., .46) / 3.1416), dots = smoothstep(r - .17, r + .17, length(fract(q) - .5));
  if (v < .60) k = mix(1., dots, smoothstep(.60, .53, v)); k *= smoothstep(.15, .21, v); k = min(k, 1. - ink); k = max(k, smoothstep(.09, .22, l) * step(.12, v));
  return mix(vec3(.055, .055, .075), vec3(.985, .985, .98), k);
}
/** The calmest of four neighbourhoods (Kuwahara): flat patches of colour with clean borders, as if cut from wood. */
vec3 flatten(vec2 p) {
  float l = lod() + .8; vec2 d = 1.55 * px / size; vec3 best = vec3(0.); float least = 1e9;
  for (int q = 0; q < 4; q++) { vec2 s = vec2(q % 2 == 0 ? -1. : 1., q < 2 ? -1. : 1.); vec3 m = vec3(0.), v = vec3(0.); for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { vec3 c = textureLod(pic, p + vec2(i, j) * s * d, l).rgb; m += c; v += c * c; } m /= 9.; v = abs(v / 9. - m * m); float n = v.r + v.g + v.b; if (n < least) { least = n; best = m; } }
  return best;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 woodblock(vec2 p) {
  vec3 c = flatten(p) * gain(); float v = clamp(L(c), 0., 1.), warm = smoothstep(.02, .12, (c.r - c.b) / (L(c) + .15) * .5), step5 = floor(v * 5. + .35) / 5.;
  vec3 cool = step5 < .15 ? vec3(.085, .11, .20) : step5 < .35 ? vec3(.13, .23, .39) : step5 < .55 ? vec3(.32, .47, .56) : step5 < .75 ? vec3(.65, .74, .71) : vec3(.95, .92, .84);
  vec3 hot = step5 < .15 ? vec3(.15, .09, .13) : step5 < .35 ? vec3(.47, .16, .13) : step5 < .55 ? vec3(.80, .36, .22) : step5 < .75 ? vec3(.93, .69, .47) : vec3(.98, .90, .77);
  vec3 ink = mix(cool, hot, warm); vec2 at = p * size / px;
  ink = mix(ink, vec3(.10, .17, .33), smoothstep(.26, 0., p.y) * .55); ink *= .93 + .10 * grain(vec2(at.x * .035, at.y * .9)) + .03 * grain(at * .8);
  return mix(ink, vec3(.07, .08, .14), smoothstep(-.045, -.14, pen(p, 1.15)));
}
vec3 letters(vec2 p) {
  vec2 cell = vec2(kana, kana * 1.18), at = p * size / cell, i = floor(at), f = fract(at); vec2 mid = (i + .5) * cell / size; vec2 k = vec2(textureSize(pic, 0)) * cell / size; vec3 c = textureLod(pic, mid, max(0., .5 * log2(k.x * k.y) - .3)).rgb * gain();
  float v = clamp(pow(L(c), .85) * 1.1, 0., .999), n = floor(v * count), g = textureLod(glyphs, vec2((n + f.x) / count, f.y), 0.).r; vec3 tint = mix(vec3(L(c)), c, 1.35);
  return vec3(.02, .025, .04) + clamp(tint * 1.25 + .06, 0., 1.) * g;
}
void main() {
  vec3 c; vec2 near = min(uv, 1. - uv) * size;
  if (min(near.x, near.y) < edge) { o = vec4(1.); return; }
  if (look == 1) c = manga(uv); else if (look == 2) c = woodblock(uv); else if (look == 3) c = letters(uv); else if (look == 4) c = texture(past, vec3(uv, layer)).rgb; else if (look == 5) c = texture(back, uv).rgb; else c = texture(pic, uv, -.35).rgb;
  o = vec4(c, 1.);
}`;
