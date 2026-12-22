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

/** Share of ordinary bubbles about the weather, the time of day, and neither. */
const TIERS = [0.5, 0.25, 0.25];
const tier = (line: Line) => (line.when?.weather ? 0 : line.when?.time ? 1 : 2);

function fits({ when }: Line, scene: Scene): boolean {
  if (when?.weather && !when.weather.includes(scene.weather)) return false;
  if (when?.time && !when.time.includes(scene.time)) return false;
  return scene.notice ? !!when?.notice?.includes(scene.notice) : !when?.notice;
}

/**
 * A line that fits the scene. The tier is drawn first, so the few weather lines are not
 * drowned out by the many general ones; within it, the least-seen lines go first.
 */
export function pickLine(lines: Line[], scene: Scene, seen: (line: Line) => number = () => 0, last?: Line, random = Math.random): Line | undefined {
  const fitting = lines.filter(l => fits(l, scene));
  const pool = fitting.length > 1 ? fitting.filter(l => l !== last) : fitting;
  const tiers = TIERS.map((share, i) => {
    const lines = pool.filter(l => tier(l) === i);
    // A tier with only a few lines gets a smaller share, or she would repeat them all evening.
    return { lines, share: Math.min(share, lines.length * 0.05) };
  }).filter(t => t.lines.length);
  let draw = random() * tiers.reduce((sum, t) => sum + t.share, 0);
  const chosen = tiers.find(t => (draw -= t.share) < 0)?.lines ?? [];
  const fewest = Math.min(...chosen.map(seen));
  const fresh = chosen.filter(l => seen(l) === fewest);
  return fresh[Math.floor(random() * fresh.length)];
}
