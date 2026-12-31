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

// Bends the noise with itself, which gives the clouds their curled, billowing edges.
vec2 curl(vec2 p) {
  return (vec2(fbm(p * 1.7 + uTime * 0.012, 3), fbm(p * 1.7 + 9.2, 3)) - 0.45) * 0.55;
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
const float ZOOM = 1.12;  // focal length, in screen heights
const vec3 SUN = vec3(0.624, 0.703, 0.340);

float flex; // how far the wing bends right now; set once per pixel

float trailing(float s) { return 0.9 - 0.21 * s - 0.55 * max(0.0, s - BEND); }
float leading(float s) { return 7.4 - 0.565 * s - 0.42 * max(0.0, s - BEND); }
float lift(float z) { return -1.85 + 0.062 * z + flex * z * z / 200.0; }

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

float foil(vec3 p) {
  vec3 w = unroll(p);
  float back = trailing(w.z), chord = max(0.25, leading(w.z) - back);
  float v = clamp(1.0 - (w.x - back) / chord, 0.0, 1.0); // 0 at the front edge, 1 at the back
  float end = 1.0 - clamp((TIP - w.z) * 2.5, 0.0, 1.0);
  float taper = sqrt(1.0 - end * end); // the tip tapers off instead of ending in a cut
  float thick = chord * 0.155 * sqrt(v + 0.0004) * (1.0 - v) * taper + 0.008;
  float camber = chord * 0.05 * v * (1.0 - v);
  float outside = max(back - w.x, w.x - back - chord);
  return max(abs(w.y - camber) - thick, max(outside, w.z - TIP)) * 0.75;
}

// Fairings that hide the flap tracks: slim canoes under the wing, pointed at the back.
float fairings(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < 3; i++) {
    float at = 5.2 + float(i) * 3.1;
    vec3 q = p - vec3(trailing(at) - 0.85, lift(at) - 0.29, at);
    float along = clamp(q.x / 3.0, 0.0, 1.0);
    float r = 0.37 * pow(along, 0.65) * sqrt(1.0 - along) + 0.004;
    q.y -= 0.18 * (1.0 - along) * (1.0 - along); // the tail sweeps up
    d = min(d, (length(vec3(q.x - along * 3.0, q.y * 0.85, q.z * 1.2)) - r) * 0.7);
  }
  return d;
}

float wing(vec3 p) { return min(foil(p), fairings(p)); }

// A gap of real width w at distance d, seen by a pixel that covers f metres. Thin gaps fade instead of breaking up.
float seam(float d, float w, float f) {
  float k = max(w, f);
  return min(1.0, w / f) * (1.0 - smoothstep(k * 0.35, k, abs(d)));
}

float sunlight(vec3 p) {
  float lit = 1.0, t = 0.06;
  for (int i = 0; i < 14; i++) {
    float d = foil(p + SUN * t);
    lit = min(lit, 14.0 * d / t);
    t += clamp(d, 0.05, 0.4);
    if (lit < 0.01 || t > 3.5) break;
  }
  return smoothstep(0.0, 1.0, lit);
}

// What a glossy surface mirrors: the sky gradient with some passing cloud.
vec3 surroundings(vec3 dir) {
  vec3 sky = mix(uBottom, uTop, smoothstep(-0.1, 0.7, dir.y));
  float cloud = fbm(dir.xz / (abs(dir.y) + 0.35) * 1.3 - vec2(uWind.x, 0.0), 3);
  return mix(sky, uLight, smoothstep(0.35, 0.65, cloud) * 0.6);
}

vec3 shadeWing(vec3 p, vec3 ray, float t) {
  vec2 e = vec2(0.003, 0);
  vec3 n = normalize(vec3(wing(p + e.xyy) - wing(p - e.xyy), wing(p + e.yxy) - wing(p - e.yxy), wing(p + e.yyx) - wing(p - e.yyx)));
  vec3 w = unroll(p);
  float back = trailing(w.z), chord = max(0.25, leading(w.z) - back);
  float u = (w.x - back) / chord;
  bool canoe = fairings(p) < foil(p);
  float top = canoe ? 0.0 : step(0.0, w.y);
  float tail = smoothstep(BEND + 0.76, BEND + 0.78, w.z);
  float day = dot(uLight, vec3(0.333));

  // How many metres of wing this pixel covers, along the chord and along the span.
  float size = t * 0.7 / (uRes.y * ZOOM), facing = min(dot(ray, n), -0.03);
  vec3 dx = size * (vec3(1, 0, 0) - ray * n.x / facing), dy = size * (vec3(0, 1, 0) - ray * n.y / facing);
  float slope = mix(0.21, 0.565, u);
  float fx = abs(dx.x + slope * dx.z) + abs(dy.x + slope * dy.z) + 1e-4;
  float fz = abs(dx.z) + abs(dy.z) + 1e-4;

  // Paint with faint streaks along the airflow, bare metal front edge, and a blue winglet.
  vec3 paint = vec3(0.80, 0.815, 0.83);
  paint *= 0.97 + 0.06 * fbm(vec2(w.x * 0.45, w.z * 6.0), 4);
  float zone = step(0.27, u) + step(0.43, u);
  paint *= 0.975 + 0.05 * hash(vec2(floor(w.z / 1.44 + 0.5), zone + 2.0));
  float metal = canoe ? 0.0 : smoothstep(-fx, fx, (u - 0.87) * chord) * (1.0 - tail);
  paint = mix(paint, vec3(0.9, 0.91, 0.93), metal);
  paint = mix(paint, TAIL, tail);

  // Gaps between the moving parts, in metres.
  float inner = step(w.z, 13.6), spoilers = step(3.6, w.z) * step(w.z, 10.8);
  float flaps = step(u, 0.27), panels = step(0.27, u) * step(u, 0.43) * spoilers, box = step(0.43, u);
  float rib = (fract(w.z / 1.44) - 0.5) * 1.44;
  float gaps = seam((u - 0.27) * chord, 0.022, fx) * inner;
  gaps = max(gaps, seam((u - 0.87) * chord, 0.012, fx) * 0.7 * (1.0 - tail));
  gaps = max(gaps, seam((u - 0.43) * chord, 0.016, fx) * spoilers * 0.9);
  gaps = max(gaps, seam(rib, 0.016, fz) * panels * 0.9);
  gaps = max(gaps, max(seam(w.z - 10.9, 0.02, fz), seam(w.z - 7.4, 0.02, fz)) * flaps);
  gaps = max(gaps, max(seam(w.z - 6.1, 0.01, fz), max(seam(w.z - 9.3, 0.01, fz), seam(w.z - 12.4, 0.01, fz))) * 0.5 * box);
  gaps = max(gaps, seam((u - 0.65) * chord, 0.01, fx) * 0.4 * inner);
  // Rivets, in rows beside the main joints.
  vec2 stud = vec2(min(abs((u - 0.455) * chord), abs((u - 0.845) * chord)), (fract(w.z / 0.09) - 0.5) * 0.09);
  gaps = max(gaps, (1.0 - smoothstep(0.006, 0.013, length(stud))) * 0.35 * (1.0 - smoothstep(0.012, 0.035, fz)) * (1.0 - tail));
  // The edge of a gap that faces the sun catches some light.
  float edge = seam((u - 0.27) * chord + 0.03, 0.014, fx) * inner + seam((u - 0.43) * chord + 0.024, 0.012, fx) * spoilers;
  paint *= (1.0 - 0.62 * gaps * top) * (1.0 + 0.12 * edge * top);

  // Light: the sky from above, bounce from the clouds below, one sun with soft shadows.
  float clear = 1.0 - 0.75 * max(max(uRain, uFog), uSnow);
  float sun = max(0.0, dot(n, SUN));
  if (canoe) sun *= smoothstep(0.0, -0.5, w.x - back); // the wing above keeps the sun off
  else if (sun > 0.0 && w.z > 11.0) sun *= sunlight(p + n * 0.02); // the winglet's shadow
  float under = canoe ? mix(0.62, 1.0, smoothstep(0.1, -0.7, w.x - back)) : 1.0; // tucked in below the wing
  vec3 above = mix(mix(uBottom, uTop, 0.4 + 0.6 * max(0.0, n.y)), uLight, 0.5);
  vec3 fill = mix(mix(uShade, uBottom, 0.5) * 0.72, above, 0.5 + 0.5 * n.y);
  vec3 lit = paint * (fill * 0.74 * under + uLight * sun * 0.52 * clear);

  vec3 bounce = reflect(ray, n);
  float fresnel = pow(1.0 - max(0.0, -dot(n, ray)), 5.0);
  float gloss = clamp(0.05 + 0.5 * fresnel + 0.4 * metal + 0.12 * uRain, 0.0, 0.8) * under * (1.0 - 0.6 * gaps * top);
  lit = mix(lit, surroundings(bounce), gloss);
  float glint = max(0.0, dot(bounce, SUN));
  lit += uLight * (pow(glint, 180.0) * 0.7 + pow(glint, 18.0) * 0.12) * clear * step(0.001, sun);

  lit += TAIL * tail * 0.6 * (1.0 - day); // lamps on the wing light up the tail colour at night
  return mix(lit, uBottom, 1.0 - exp(-t * mix(0.006, 0.075, uFog))); // the air between us and the tip
}

// Returns colour, already multiplied by its coverage, and coverage.
vec4 drawWing(vec2 at) {
  vec3 ray = normalize(vec3((at.x - 0.5 * uRes.x) / uRes.y, at.y / uRes.y - 0.6, ZOOM));
  if (ray.y > 0.16) return vec4(0);
  float t = 1.5;
  for (int i = 0; i < 110; i++) {
    float d = wing(ray * t);
    if (d < 0.0003 * t) return vec4(shadeWing(ray * t, ray, t), 1.0);
    // The winglet rises where the flat wing ends: don't leap over it from this side.
    float ahead = BEND - ray.z * t;
    t += ahead > 0.0 ? min(d, ahead + 0.05) : d;
    if (t > 22.0) break;
  }
  return vec4(0);
}

// The red light every left wing carries, with the halo it gets from the air and the pane.
vec3 lamp(vec2 uv, float aspect) {
  vec3 at = vec3(trailing(BEND + 0.2) + 0.9, lift(BEND) + 0.09, BEND + 0.2);
  float d = length(vec2((uv.x - 0.5) * aspect, uv.y - 0.6) - at.xy / at.z * ZOOM);
  float dark = 1.25 - dot(uLight, vec3(0.333));
  float murk = 1.0 + uFog + uRain;
  return vec3(1.0, 0.12, 0.08) * dark * (exp(-d * d * 60000.0) * 1.3 + exp(-d * 75.0 / murk) * 0.45);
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
    c += curl(c);
    float t = fbm(c, 7);
    float edge = mix(0.56, 0.3, uCover) + (1.0 - near) * 0.03;
    float d = smoothstep(edge, edge + uSoft, t);
    if (d > 0.001) {
      // Look towards the sun twice: close by for the crisp billows, further off for the big shaded masses.
      float relief = (t - fbm(c + vec2(0.05, 0.11), 6)) * 2.4 + (t - fbm(c + vec2(0.17, 0.36), 4)) * 1.7;
      float lit = clamp(0.64 + relief - (t - edge) * 0.75, 0.0, 1.0);
      lit = min(1.0, lit + (1.0 - d) * d * 0.7); // thin edges glow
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

  float rough = uRain + uSnow;
  flex = sin(uTime * 0.9) * 0.05 + rough * (sin(uTime * 5.3) * 0.03 + sin(uTime * 8.9) * 0.015);
  // Four rays per pixel, on a rotated grid, keep the edges of the wing smooth.
  vec4 plane = vec4(0);
  for (int i = 0; i < 4; i++) {
    vec2 o = i == 0 ? vec2(-0.125, -0.375) : i == 1 ? vec2(0.375, -0.125) : i == 2 ? vec2(0.125, 0.375) : vec2(-0.375, 0.125);
    plane += drawWing(gl_FragCoord.xy + o) * 0.25;
  }
  col = col * (1.0 - plane.a) + plane.rgb;
  col += lamp(uv, aspect);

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
