export type Weather = "clear" | "cloudy" | "rain" | "snow" | "hot" | "unknown";
export type TimeOfDay = "morning" | "day" | "evening" | "night";
export type Mood = "idle" | "happy";
/** One-off situations Luna announces once: bad air, strong sun, a public holiday. */
export type Notice = "air-bad" | "air-very-bad" | "uv-high" | "holiday";
export const NOTICES: readonly Notice[] = ["air-bad", "air-very-bad", "uv-high", "holiday"];

export type SpriteState =
  | "default"
  | "sunny"
  | "rain"
  | "snow"
  | "hot"
  | "sleepy"
  | "happy"
  | "talking";

export interface Line {
  when?: { weather?: Weather[]; time?: TimeOfDay[]; notice?: Notice[] };
  /** The phrase in the language being learned. */
  text: string;
  /** How to read `text`, written in Hangul for Korean beginners. */
  read: string;
  ko: string;
}

/** Built-in character data. See CONTRIBUTING.md. */
export interface CharacterPack {
  id: string;
  name: string;
  sprites: Record<SpriteState, string>;
  outfitNames: string[];
  outfits?: Record<SpriteState, string>[];
  /** True when the pack ships `daily/<look>.png` for the time-and-weather wardrobe. */
  daily?: boolean;
  lines: Line[];
  reactions?: Line[];
  /** Symbol and color of the sparks that fly when the character is clicked. */
  accent?: { symbol: string; color: string };
}

export interface Scene {
  weather: Weather;
  time: TimeOfDay;
  mood: Mood;
  /** Set only while announcing a notice; notice lines never appear otherwise. */
  notice?: Notice;
}

const HOT_CELSIUS = 28;
const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 66, 67, 80, 81, 82, 95, 96, 99]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

/** Open-Meteo WMO weather code + temperature → Weather. */
export function classifyWeather(code: number, tempC: number): Weather {
  if (SNOW_CODES.has(code)) return "snow";
  if (RAIN_CODES.has(code)) return "rain";
  if (tempC >= HOT_CELSIUS) return "hot";
  if (code <= 1) return "clear";
  return "cloudy";
}

export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 18) return "day";
  if (hour >= 18 && hour < 23) return "evening";
  return "night";
}

const WEATHER_SPRITE: Record<Weather, SpriteState> = {
  clear: "sunny",
  cloudy: "default",
  rain: "rain",
  snow: "snow",
  hot: "hot",
  unknown: "default",
};

/** Priority: happy (just clicked) > sleepy (night) > weather > default. */
export function spriteFor(scene: Scene): SpriteState {
  if (scene.mood === "happy") return "happy";
  if (scene.time === "night") return "sleepy";
  return WEATHER_SPRITE[scene.weather];
}

function specificity(line: Line, scene: Scene): number {
  const w = line.when?.weather;
  const t = line.when?.time;
  const n = line.when?.notice;
  if (w && !w.includes(scene.weather)) return -1;
  if (t && !t.includes(scene.time)) return -1;
  if (n ? !scene.notice || !n.includes(scene.notice) : scene.notice) return -1;
  return (w ? 1 : 0) + (t ? 1 : 0) + (n ? 1 : 0);
}

/** Most specific matching lines win; random among them, avoiding an immediate repeat. */
export function pickLine(lines: Line[], scene: Scene, last?: Line, random = Math.random): Line | undefined {
  let best = -1;
  let pool: Line[] = [];
  for (const line of lines) {
    const s = specificity(line, scene);
    if (s > best) {
      best = s;
      pool = [line];
    } else if (s === best && s >= 0) {
      pool.push(line);
    }
  }
  if (best < 0) return undefined;
  const fresh = pool.length > 1 ? pool.filter((l) => l !== last) : pool;
  return fresh[Math.floor(random() * fresh.length)];
}
