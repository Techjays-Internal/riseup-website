// Hero sky: single-scattering atmosphere (Rayleigh + Mie), seen through a long lens from a hill.
// The sun's colour comes from the air its light passes through, so it rises deep red and pales
// as it climbs. Distant ridgelines sit in aerial haze. Rendered on demand, not every frame.

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uHorizon;   // horizon row, fraction of the canvas from the bottom
uniform float uFocal;     // focal length in pixels
uniform float uSunEl;     // sun elevation, radians
uniform float uSunAz;     // sun azimuth, radians (0 = straight ahead)
uniform float uExposure;
uniform float uSunR;      // apparent radius, radians
out vec4 outColor;

#define PI 3.14159265
const float RP = 6371e3;
const float RA = 6471e3;
const vec3 KR = vec3(5.5e-6, 13.0e-6, 22.4e-6);
const float KM = 42e-6;          // a little dusty: winter haze warms the sun
const float HR = 8e3;
const float HM = 1.4e3;
const vec3 KO = vec3(0.650e-6, 1.881e-6, 0.085e-6) * 2.5;  // ozone keeps twilight blue, not olive
const float G = 0.758;
const vec3 R0 = vec3(0.0, RP + 300.0, 0.0);

vec2 rsi(vec3 r0, vec3 rd, float sr) {
  float b = dot(rd, r0);
  float c = dot(r0, r0) - sr * sr;
  float d = b * b - c;
  if (d < 0.0) return vec2(1e9, -1e9);
  d = sqrt(d);
  return vec2(-b - d, -b + d);
}

// Optical depth (Rayleigh, Mie) from p toward s, or -1 if the planet blocks it.
vec2 depthToSun(vec3 p, vec3 s) {
  float len = rsi(p, s, RA).y;
  float st = len / 8.0, t = 0.0;
  vec2 od = vec2(0.0);
  for (int j = 0; j < 8; j++) {
    float h = length(p + s * (t + st * 0.5)) - RP;
    if (h < 0.0) return vec2(-1.0);
    od += vec2(exp(-h / HR), exp(-h / HM)) * st;
    t += st;
  }
  return od;
}

vec3 sky(vec3 r, vec3 s) {
  vec2 p = rsi(R0, r, RA);
  p.x = max(p.x, 0.0);
  vec2 g = rsi(R0, r, RP);
  if (g.x > 0.0) p.y = min(p.y, g.x);
  float st = (p.y - p.x) / 16.0, t = p.x;
  float mu = dot(r, s), mumu = mu * mu, gg = G * G;
  float pR = 3.0 / (16.0 * PI) * (1.0 + mumu);
  float pM = 3.0 / (8.0 * PI) * ((1.0 - gg) * (mumu + 1.0)) / (pow(1.0 + gg - 2.0 * mu * G, 1.5) * (2.0 + gg));
  vec3 tR = vec3(0.0), tM = vec3(0.0);
  vec2 od = vec2(0.0);
  for (int i = 0; i < 16; i++) {
    vec3 x = R0 + r * (t + st * 0.5);
    float h = length(x) - RP;
    vec2 d = vec2(exp(-h / HR), exp(-h / HM)) * st;
    od += d;
    vec2 j = depthToSun(x, s);
    if (j.x >= 0.0) {
      vec3 att = exp(-((KR + KO) * (od.x + j.x) + KM * 1.1 * (od.y + j.y)));
      tR += d.x * att;
      tM += d.y * att;
    }
    t += st;
  }
  return 22.0 * (pR * KR * tR + pM * KM * tM);
}

float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float ridge(float x, float seed) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * (1.0 - abs(noise(x + seed) * 2.0 - 1.0)); x *= 2.1; a *= 0.5; }
  return v;
}

vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 px = gl_FragCoord.xy;
  float u = (px.x - uRes.x * 0.5) / uFocal;
  float v = (px.y - uHorizon * uRes.y) / uFocal;
  vec3 dir = normalize(vec3(u, v, 1.0));
  vec3 s = vec3(sin(uSunAz) * cos(uSunEl), sin(uSunEl), cos(uSunAz) * cos(uSunEl));

  // Two ridgelines: far (pale, hazy) and near (darker).
  float far = 0.004 + 0.016 * ridge(u * 5.0, 3.1);
  float near = -0.004 + 0.014 * ridge(u * 3.2, 11.7);

  vec3 col;
  if (v > far) {
    col = sky(dir, s);
    // The sun's disc and the glare around it, both seen through the same air.
    vec2 od = depthToSun(R0, s);
    vec3 T = od.x >= 0.0 ? exp(-((KR + KO) * od.x + KM * 1.1 * od.y)) : vec3(0.0);
    float ang = acos(clamp(dot(dir, s), -1.0, 1.0));
    if (ang < uSunR) {
      float q = ang / uSunR;
      float limb = 1.0 - 0.55 * (1.0 - sqrt(1.0 - q * q));
      // Kept below clipping so the disc keeps its colour, as on a well-exposed photograph.
      col += T * vec3(1.0, 0.9, 0.78) * 11.0 * limb;
    }
    col += T * vec3(1.0, 0.78, 0.55) * (1.2 * exp(-ang * 30.0) + 0.45 * exp(-ang * 7.0));
  } else {
    vec3 haze = sky(normalize(vec3(u, 0.004, 1.0)), s);
    vec3 land = vec3(0.012, 0.012, 0.03);
    col = v > near ? mix(land, haze, 0.72) : mix(land, haze, 0.38);
  }

  col = aces(col * uExposure);
  col = pow(col, vec3(1.0 / 2.2));
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 1.18);
  col += (fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
  return s;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Where things sit, in CSS pixels relative to the canvas. */
export interface SkyLayout {
  horizon: number;   // distance of the horizon from the canvas bottom
  sunX: number;      // x the sun rises at
  cap: number;       // height of the wordmark above the horizon
}

/**
 * Starts the sky. `getRise` returns the scroll part of the sunrise (0..1). The sun rises behind
 * the wordmark's silhouette and ends just clear of it. Returns false when WebGL2 isn't available.
 */
export function startSun(canvas: HTMLCanvasElement, getRise: () => number, getLayout: () => SkyLayout): boolean {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  const prog = gl.createProgram()!;
  try {
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  } catch {
    return false;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = u('uRes'), uHorizon = u('uHorizon'), uFocal = u('uFocal'), uSunEl = u('uSunEl'), uSunAz = u('uSunAz'), uExposure = u('uExposure'), uSunR = u('uSunR');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  const INTRO_MS = 3200;
  let rise = -1;
  let last = '';
  let raf = 0;

  const frame = (now: number) => {
    raf = 0;
    // The sky is smooth, so it renders below screen resolution and is scaled up.
    const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.55;
    const w = Math.max(2, Math.round(canvas.clientWidth * scale)), h = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }

    const still = reduce.matches;
    const k = still ? 1 : Math.min((now - start) / INTRO_MS, 1);
    const intro = smooth(0, 1, k);
    const target = intro * 0.22 + getRise() * 0.78;
    rise = rise < 0 || still ? target : rise + (target - rise) * 0.14;
    const animating = !still && (k < 1 || Math.abs(target - rise) > 0.0005);

    const L = getLayout();
    const k2 = w / Math.max(canvas.clientWidth, 1);            // CSS px → render px
    const focal = h / (2 * Math.tan((50 * Math.PI) / 360));   // ~50° vertical field of view
    const horizon = L.horizon / Math.max(canvas.clientHeight, 1);
    const sunR = 0.042;                                         // ~2.4°, enlarged like a long lens
    const az = Math.atan((L.sunX * k2 - w * 0.5) / focal);
    // From pre-dawn (-3°) until the disc has just cleared the top of the wordmark.
    const elEnd = Math.atan((L.cap * k2) / focal) + sunR * 1.6;
    const el = -0.05 + rise * (elEnd + 0.05);
    // Exposure falls as the sun climbs, so the sky keeps its colour instead of washing out.
    const exposure = 0.3 + 1.87 * (1 - smooth(-0.05, 0.04, el));

    const key = [w, h, el.toFixed(5), horizon.toFixed(4), az.toFixed(4), sunR.toFixed(4)].join();
    if (key !== last) {
      last = key;
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uHorizon, horizon);
      gl.uniform1f(uFocal, focal);
      gl.uniform1f(uSunEl, el);
      gl.uniform1f(uSunAz, az);
      gl.uniform1f(uExposure, exposure);
      gl.uniform1f(uSunR, sunR);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (animating && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', kick);
  window.addEventListener('scroll', kick, { passive: true });
  reduce.addEventListener('change', kick);
  kick();
  return true;
}
