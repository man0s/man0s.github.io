type RGB = `#${string}`;

export interface Weather {
  label: string;
  /** Page colours. Text must stay readable on both `bg` and `light`. */
  bg: RGB;
  ink: RGB;
  punch: RGB;
  /** Shader colours: sky gradient, then sunlit and shaded cloud. */
  top: RGB;
  bottom: RGB;
  light: RGB;
  shade: RGB;
  /** 0 to 1 */
  cover: number;
  /** Cloud edge: small is crisp, large is hazy. */
  soft: number;
  rain: number;
  fog: number;
  snow: number;
  stars: number;
}

export const weathers = {
  daylight: {
    label: "Daylight",
    bg: "#b4daf0", ink: "#4d0e1b", punch: "#b81a39",
    top: "#7dbde8", bottom: "#c4e4f6", light: "#ffffff", shade: "#a9cbe2",
    cover: 0.3, soft: 0.12, rain: 0, fog: 0, snow: 0, stars: 0,
  },
  night: {
    label: "Night",
    bg: "#13213f", ink: "#f2f5fa", punch: "#ffb454",
    top: "#0a1430", bottom: "#1d3159", light: "#46598a", shade: "#18264a",
    cover: 0.28, soft: 0.16, rain: 0, fog: 0, snow: 0, stars: 1,
  },
  overcast: {
    label: "Overcast",
    bg: "#e2e7ec", ink: "#14181d", punch: "#1d4ed8",
    top: "#c3cdd8", bottom: "#dfe5ea", light: "#ffffff", shade: "#bcc7d2",
    cover: 0.72, soft: 0.2, rain: 0, fog: 0.1, snow: 0, stars: 0,
  },
  rain: {
    label: "Rain",
    bg: "#2f3f50", ink: "#f4f7fa", punch: "#a9d6f2",
    top: "#223040", bottom: "#42566a", light: "#566a7e", shade: "#26343f",
    cover: 0.75, soft: 0.22, rain: 1, fog: 0.15, snow: 0, stars: 0,
  },
  fog: {
    label: "Fog",
    bg: "#d3dadd", ink: "#1b2226", punch: "#9c1c37",
    top: "#8d9fa8", bottom: "#a3b3ba", light: "#e9edee", shade: "#8a9ca5",
    cover: 0.4, soft: 0.35, rain: 0, fog: 1, snow: 0, stars: 0,
  },
  snow: {
    label: "Snow",
    bg: "#c3d1dd", ink: "#12233a", punch: "#8a1538",
    top: "#8fa6bb", bottom: "#ccd9e3", light: "#eaf0f5", shade: "#9cb0c2",
    cover: 0.6, soft: 0.26, rain: 0, fog: 0.15, snow: 1, stars: 0,
  },
  sunset: {
    label: "Sunset",
    bg: "#f6b993", ink: "#3a1030", punch: "#a3123f",
    top: "#e58d8a", bottom: "#fcd79c", light: "#fff0d6", shade: "#dc9091",
    cover: 0.32, soft: 0.14, rain: 0, fog: 0, snow: 0, stars: 0,
  },
} satisfies Record<string, Weather>;

export type WeatherName = keyof typeof weathers;
export const names = Object.keys(weathers) as WeatherName[];
