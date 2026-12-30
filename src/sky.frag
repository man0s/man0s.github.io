#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;   // seconds
uniform vec2 uWind;    // distance the air has travelled
uniform float uLean;   // how far the wind tilts the rain
uniform vec3 uTop, uBottom, uLight, uShade;
uniform float uCover, uSoft, uRain, uFog, uSnow, uStars;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

const mat2 TURN = mat2(1.6, 1.2, -1.2, 1.6);

float fbm(vec2 p, int octaves) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < octaves; i++) {
    sum += amp * noise(p);
    p = TURN * p + 7.3;
    amp *= 0.5;
  }
  return sum;
}

// How thick the cloud is at p. Warping the noise with itself gives the curled, billowing edges.
float thickness(vec2 p) {
  vec2 warp = vec2(fbm(p * 1.7 + uTime * 0.012, 3), fbm(p * 1.7 + 9.2, 3)) - 0.45;
  return fbm(p + warp * 0.55, 6);
}

float streaks(vec2 p, float scale, float speed) {
  p.x += (p.y - 1.0) * (0.12 - uLean);
  p *= vec2(scale, scale * 0.09);
  float column = floor(p.x);
  p.y += uTime * speed + hash(vec2(column, 3.0)) * 40.0;
  float drop = hash(vec2(column, floor(p.y)));
  vec2 f = fract(p);
  float line = smoothstep(0.09, 0.0, abs(f.x - 0.5)) * smoothstep(0.0, 0.5, f.y) * smoothstep(1.0, 0.85, f.y);
  return line * step(0.72, drop);
}

float flakes(vec2 p, float scale, float speed) {
  p *= scale;
  p.y += uTime * speed;
  float row = floor(p.y);
  p.x += sin(uTime * 0.6 + row * 1.7) * 0.25 - uWind.x * scale * 0.5;
  vec2 cell = floor(p), f = fract(p) - 0.5;
  float h = hash(cell);
  vec2 at = (vec2(hash(cell + 1.7), hash(cell + 5.3)) - 0.5) * 0.6;
  float size = mix(0.06, 0.16, hash(cell + 9.1));
  return step(0.45, h) * smoothstep(size, size * 0.3, length(f - at));
}

const vec3 TAIL = vec3(0.02, 0.17, 0.48); // deep Aegean blue

// ---- The wing: a real 3D shape, seen from a seat just behind it ----
// x points to the nose, y up, z out along the wing. Units are roughly metres.

const float BEND = 14.2;  // where the wing starts curving up into the winglet
const float RADIUS = 0.9;
const float ANGLE = 1.25;
const float TIP = 17.0;

float trailing(float s) { return 0.9 - 0.21 * s - 0.55 * max(0.0, s - BEND); }
float leading(float s) { return 7.4 - 0.565 * s - 0.42 * max(0.0, s - BEND); }

float lift(float z) {
  float rough = uRain + uSnow;
  float flex = sin(uTime * 0.9) * 0.05 + rough * (sin(uTime * 5.3) * 0.03 + sin(uTime * 8.9) * 0.015);
  return -1.85 + 0.062 * z + flex * z * z / 200.0;
}

// Unrolls the curved winglet, so the whole wing can be described as one flat strip.
vec3 unroll(vec3 p) {
  float y = p.y - lift(min(p.z, BEND));
  if (p.z < BEND) return vec3(p.x, y, p.z);
  vec2 c = vec2(p.z - BEND, RADIUS - y);
  float a = clamp(atan(c.x, c.y), 0.0, ANGLE);
  if (a < ANGLE && c.y > -0.2) return vec3(p.x, RADIUS - length(c), BEND + RADIUS * a);
  vec2 along = vec2(cos(ANGLE), sin(ANGLE));
  vec2 from = vec2(c.x, y) - vec2(RADIUS * sin(ANGLE), RADIUS * (1.0 - cos(ANGLE)));
  return vec3(p.x, dot(from, vec2(-along.y, along.x)), BEND + RADIUS * ANGLE + dot(from, along));
}

float wing(vec3 p) {
  vec3 w = unroll(p);
  float back = trailing(w.z), chord = max(0.25, leading(w.z) - back);
  float v = clamp(1.0 - (w.x - back) / chord, 0.0, 1.0); // 0 at the front edge, 1 at the back
  float thick = chord * 0.155 * sqrt(v + 0.0004) * (1.0 - v) + 0.008;
  float outside = max(back - w.x, w.x - back - chord);
  float d = max(abs(w.y) - thick, max(outside, w.z - TIP)) * 0.75;
  // Fairings that hide the flap tracks, poking out behind the wing.
  for (int i = 0; i < 3; i++) {
    float at = 5.2 + float(i) * 3.1;
    vec3 q = p - vec3(trailing(at) + 0.25, lift(at) - 0.13, at);
    vec3 r = vec3(0.95, 0.13, 0.11);
    float k = length(q / r);
    d = min(d, (k - 1.0) * 0.11);
  }
  return d;
}

float seam(float v, float at, float width) { return 1.0 - smoothstep(0.0, width, abs(v - at)); }

// Returns colour and coverage.
vec4 drawWing(vec2 uv, float aspect) {
  vec3 ray = normalize(vec3((uv.x - 0.5) * aspect, uv.y - 0.6, 1.12));
  if (ray.y > 0.16) return vec4(0);
  float t = 1.5, nearest = 1.0, pixel = 1.3 / uRes.y;
  bool hit = false;
  for (int i = 0; i < 90; i++) {
    float d = wing(ray * t);
    nearest = min(nearest, d / (t * pixel));
    if (d < 0.0006 * t) { hit = true; break; }
    t += d;
    if (t > 26.0) break;
  }
  if (!hit && nearest >= 1.0) return vec4(0);

  vec3 p = ray * min(t, 19.0);
  vec2 e = vec2(0.004, 0);
  vec3 n = normalize(vec3(wing(p + e.xyy) - wing(p - e.xyy), wing(p + e.yxy) - wing(p - e.yxy), wing(p + e.yyx) - wing(p - e.yyx)));
  vec3 w = unroll(p);
  float back = trailing(w.z), chord = max(0.25, leading(w.z) - back);
  float u = (w.x - back) / chord;
  float top = step(0.0, w.y);

  // Paint, bare metal front edge, and a blue winglet.
  float grime = fbm(vec2(w.x * 0.8, w.z * 5.0), 3);
  vec3 paint = vec3(0.70, 0.72, 0.74) * (0.9 + 0.2 * grime);
  float metal = smoothstep(0.86, 0.875, u);
  paint = mix(paint, vec3(0.86, 0.88, 0.9), metal);
  float tail = smoothstep(BEND + 0.75, BEND + 0.8, w.z);
  paint = mix(paint, TAIL, tail);

  // Gaps between the moving parts, drawn in metres so they keep their size.
  float px = max(0.012, t * pixel * 1.1);
  float x = u * chord;
  float gaps = 0.0;
  float inner = step(w.z, 13.6);
  gaps = max(gaps, seam(u, 0.27, px / chord) * inner);
  gaps = max(gaps, seam(u, 0.865, px / chord) * 0.6 * (1.0 - tail));
  float spoilers = step(3.4, w.z) * step(w.z, 10.6);
  gaps = max(gaps, seam(u, 0.43, px / chord) * spoilers * 0.8);
  float rib = abs(fract(w.z / 1.44) - 0.5) * 1.44;
  gaps = max(gaps, (1.0 - smoothstep(0.0, px, abs(rib - 0.72 + 0.72 * step(rib, 0.36)))) * step(0.27, u) * step(u, 0.43) * spoilers * 0.8);
  gaps = max(gaps, (seam(w.z, 10.9, px) + seam(w.z, 7.4, px)) * step(u, 0.27));
  gaps = max(gaps, (seam(w.z, 6.1, px) + seam(w.z, 9.3, px) + seam(w.z, 12.4, px)) * 0.35 * step(0.43, u));
  gaps *= top;
  paint *= 1.0 - 0.6 * gaps;

  // Light: the sky from above, bounce from the clouds below, one soft sun.
  vec3 sun = normalize(vec3(0.55, 0.62, 0.3));
  float day = dot(uLight, vec3(0.333));
  vec3 sky = mix(uBottom, uTop, 0.4 + 0.6 * max(0.0, n.y));
  vec3 fill = mix(uShade * 0.55, mix(sky, uLight, 0.45), 0.5 + 0.5 * n.y);
  float clear = 1.0 - 0.6 * max(max(uRain, uFog), uSnow);
  vec3 lit = paint * (fill * 0.72 + uLight * max(0.0, dot(n, sun)) * 0.5 * clear);
  vec3 bounce = reflect(ray, n);
  float gloss = pow(1.0 - max(0.0, -dot(n, ray)), 4.0);
  vec3 mirrored = mix(uBottom, uTop, smoothstep(-0.1, 0.7, bounce.y));
  lit = mix(lit, mirrored * mix(0.9, 1.1, day), (0.1 + 0.55 * gloss) * mix(0.8, 1.2, metal) * (1.0 + 0.6 * uRain));
  lit += uLight * pow(max(0.0, dot(bounce, sun)), 40.0) * 0.5 * clear;

  lit += TAIL * tail * 0.6 * (1.0 - day); // lamps on the wing light up the tail colour at night

  // Air between us and the tip, and the red light every left wing carries.
  lit = mix(lit, uBottom, (1.0 - exp(-t * mix(0.006, 0.075, uFog))) );
  vec3 lamp = vec3(trailing(BEND + 0.2) + 0.9, lift(BEND) + 0.07, BEND + 0.2);
  float glow = exp(-dot(p - lamp, p - lamp) * 60.0);
  lit += vec3(1.0, 0.12, 0.08) * glow * (1.3 - day);
  return vec4(lit, hit ? 1.0 : 1.0 - nearest);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, uv.y));

  if (uStars > 0.01) {
    vec2 cell = floor(p * 42.0), f = fract(p * 42.0) - 0.5;
    float h = hash(cell);
    vec2 at = (vec2(hash(cell + 3.1), hash(cell + 8.7)) - 0.5) * 0.7;
    float twinkle = 0.7 + 0.3 * sin(uTime * (1.0 + h * 2.0) + h * 40.0);
    col += uStars * step(0.9, h) * smoothstep(0.09, 0.0, length(f - at)) * twinkle * vec3(0.75, 0.82, 1.0);
  }

  // A far layer, then a near one that travels faster.
  for (int i = 0; i < 2; i++) {
    float near = float(i);
    vec2 c = p * mix(vec2(2.9, 4.6), vec2(1.7, 2.7), near);
    c -= uWind * mix(0.6, 1.5, near);
    c += 3.0 + near * 17.0;
    float t = thickness(c);
    float edge = mix(0.56, 0.3, uCover) + (1.0 - near) * 0.03;
    float d = smoothstep(edge, edge + uSoft, t);
    if (d > 0.001) {
      // Brighter where the cloud thins out towards the sun, darker underneath.
      float relief = t - thickness(c + vec2(0.09, 0.2));
      float lit = clamp(0.62 + relief * 3.2 - (t - edge) * 0.7, 0.0, 1.0);
      col = mix(col, mix(uShade, uLight, lit), d * mix(0.6, 1.0, near));
    }
  }

  if (uFog > 0.01) {
    float drift = uWind.x * 0.6;
    float bank = fbm(vec2(p.x * 1.1 - drift, p.y * 2.6 + uTime * 0.02), 4);
    float veil = fbm(vec2(p.x * 0.7 - drift * 1.7, p.y * 1.5 - 4.0), 3);
    float f = smoothstep(0.25, 0.7, bank * 0.6 + veil * 0.6 + (0.45 - uv.y) * 0.6);
    col = mix(col, uLight, f * uFog * 0.96);
  }

  vec4 plane = drawWing(uv, aspect);
  col = mix(col, plane.rgb, plane.a);

  if (uRain > 0.01) {
    float rain = streaks(p, 34.0, 4.6) * 0.30 + streaks(p + 5.0, 62.0, 3.6) * 0.18 + streaks(p + 9.0, 105.0, 2.9) * 0.10;
    col += rain * uRain * vec3(0.72, 0.84, 0.95);
  }

  if (uSnow > 0.01) {
    float snow = 0.0;
    for (int i = 0; i < 4; i++) {
      float n = float(i);
      snow = max(snow, flakes(p + n * 3.7, 9.0 + n * 7.0, 1.3 + n * 0.5) * (1.0 - n * 0.17));
    }
    col = mix(col, vec3(1.0), snow * uSnow);
  }

  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // hides banding in the gradients
  color = vec4(col, 1.0);
}
