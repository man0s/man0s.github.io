import fragment from "./sky.frag?raw";
import { weathers, type Weather, type WeatherName } from "./weather";

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }`;

const COLORS = ["top", "bottom", "light", "shade"] as const;
const AMOUNTS = ["cover", "soft", "rain", "fog", "snow", "stars"] as const;
const BREEZE = 0.022; // the wind that always blows, in screen heights per second
const MAX_PIXELS = 2_400_000;
const SLOW = 1 / 40; // seconds per frame; anything slower and the sky gives up some sharpness

const toRGB = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toValues = (w: Weather) => [...COLORS.flatMap((key) => toRGB(w[key])), ...AMOUNTS.map((key) => w[key])];
const uniform = (key: string) => "u" + key[0].toUpperCase() + key.slice(1);

/** Draws the sky into the canvas. Returns null when WebGL2 is missing: the page keeps its flat colour. */
export function createSky(canvas: HTMLCanvasElement, first: WeatherName) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Sky shader failed", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [uRes, uTime, uWind, uLean] = ["uRes", "uTime", "uWind", "uLean"].map(at);
  const uColors = COLORS.map((key) => at(uniform(key)));
  const uAmounts = AMOUNTS.map((key) => at(uniform(key)));

  let target = toValues(weathers[first]);
  let now = [...target];
  let time = 40;
  const travelled = { x: 0, y: 0 };
  const wind = { x: 1.6, y: 0 }; // the clouds arrive fast
  const pull = { x: 0, y: 0 }; // what the pointer asks for; the wind follows it slowly
  let lean = 0;
  let last = 0;
  let frame = 0;
  let quality = 1;
  let pace = 0; // average seconds per frame
  let counted = 0;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (w * h))) * quality;
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const step = (dt: number) => {
    time += dt;
    const follow = 1 - Math.exp(-1.5 * dt);
    const fade = Math.exp(-1.1 * dt);
    for (const axis of ["x", "y"] as const) {
      const calm = axis === "x" ? BREEZE : 0;
      wind[axis] += (calm + pull[axis] - wind[axis]) * follow;
      pull[axis] *= fade;
      travelled[axis] += wind[axis] * dt;
    }
    lean += (Math.max(-0.35, Math.min(0.35, wind.x * 0.9)) - lean) * follow;
    const ease = 1 - Math.exp(-3 * dt);
    now = now.map((value, i) => value + (target[i] - value) * ease);
  };

  const draw = () => {
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, time);
    gl.uniform2f(uWind, travelled.x, travelled.y);
    gl.uniform1f(uLean, lean);
    uColors.forEach((u, i) => gl.uniform3f(u, now[i * 3], now[i * 3 + 1], now[i * 3 + 2]));
    uAmounts.forEach((u, i) => gl.uniform1f(u, now[COLORS.length * 3 + i]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Phones and old laptops: when frames keep coming late, draw fewer pixels.
  const keepUp = (dt: number) => {
    if (dt > 0.25) return; // the tab was away
    pace += (dt - pace) / Math.min(++counted, 30);
    if (counted < 45 || pace < SLOW || quality < 0.5) return;
    quality *= 0.8;
    counted = 0;
    resize();
  };

  const loop = (t: number) => {
    keepUp((t - last) / 1000);
    step(Math.min((t - last) / 1000, 0.05));
    last = t;
    draw();
    frame = requestAnimationFrame(loop);
  };

  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(canvas);

  return {
    play() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    pause() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    set(name: WeatherName) {
      target = toValues(weathers[name]);
      if (!frame) {
        now = [...target];
        draw();
      }
    },
    /** Pointer movement in screen heights: it stirs up a breeze that way. */
    blow(dx: number, dy: number) {
      pull.x = Math.max(-0.7, Math.min(0.7, pull.x + dx * 0.5));
      pull.y = Math.max(-0.08, Math.min(0.08, pull.y + dy * 0.08));
    },
  };
}
