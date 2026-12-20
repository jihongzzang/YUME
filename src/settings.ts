import type { Place } from "./weather";

export interface Settings {
  closeUp: boolean;
  wardrobeChoices: Record<string, number>;
  weatherAlerts: boolean;
  effects: boolean;
  characterId: string;
  place: Place;
  /** Minutes between idle bubbles; 0 turns idle bubbles off. */
  bubbleEveryMin: number;
  showTranslation: boolean;
  /** Hangul pronunciation under the Japanese line. */
  showReading: boolean;
  dailyBubbleCap: number;
}

const KEY = "yume.settings.v1";
const COUNT_KEY = "yume.bubbles.v1";

export const DEFAULT_SETTINGS: Settings = {
  closeUp: false,
  wardrobeChoices: {},
  weatherAlerts: true,
  effects: true,
  characterId: "luna",
  place: { name: "서울", latitude: 37.5665, longitude: 126.978 },
  bubbleEveryMin: 45,
  showTranslation: true,
  showReading: true,
  dailyBubbleCap: 12,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}

const today = () => new Date().toLocaleDateString("sv-SE");

/** Idle bubbles shown today. Click-triggered bubbles don't count toward the cap. */
export function bubblesToday(): number {
  try {
    const { date, count } = JSON.parse(localStorage.getItem(COUNT_KEY) ?? "{}");
    return date === today() ? Number(count) || 0 : 0;
  } catch {
    return 0;
  }
}

export function countBubble(): void {
  localStorage.setItem(COUNT_KEY, JSON.stringify({ date: today(), count: bubblesToday() + 1 }));
}
