import { koreanCities } from "./cities";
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
  /** Language pack mixed into the character's lines; "" for the character's lines only. */
  studyLang: string;
}

const KEY = "yume.settings.v1";
const COUNT_KEY = "yume.bubbles.v1";
const POSITION_KEY = "yume.position.v1";
const NOTICE_KEY = "yume.notices.v1";
const SEEN_KEY = "yume.seen.v1";

export const DEFAULT_SETTINGS: Settings = {
  closeUp: false,
  wardrobeChoices: {},
  weatherAlerts: true,
  effects: true,
  characterId: "luna",
  place: { name: "서울", latitude: 37.5665, longitude: 126.978, country: "KR" },
  bubbleEveryMin: 45,
  showTranslation: true,
  showReading: true,
  dailyBubbleCap: 12,
  studyLang: "ja",
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const { version, ...saved } = JSON.parse(raw);
    const s: Settings = { ...DEFAULT_SETTINGS, ...saved };
    // Before 0.9.3, a search for 부산 or 대구 could save a village or a North Korean town of that name.
    const known = version === undefined && [undefined, "KR", "KP"].includes(s.place.country) ? koreanCities(s.place.name) : [];
    if (known.length === 1) s.place = known[0].place;
    return s;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify({ ...s, version: 2 }));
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

export interface Position { x: number; y: number }

/** Last window position in physical pixels. */
export function loadPosition(): Position | null {
  try {
    const { x, y } = JSON.parse(localStorage.getItem(POSITION_KEY) ?? "null") ?? {};
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  } catch {
    return null;
  }
}

export function savePosition(p: Position): void {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify(p));
  } catch {}
}

/** Notices already announced today, so each appears at most once a day. */
export function noticeShown(key: string): boolean {
  try {
    const { date, keys } = JSON.parse(localStorage.getItem(NOTICE_KEY) ?? "{}");
    return date === today() && Array.isArray(keys) && keys.includes(key);
  } catch {
    return false;
  }
}

export function markNotice(key: string): void {
  try {
    const { date, keys } = JSON.parse(localStorage.getItem(NOTICE_KEY) ?? "{}");
    const shown = date === today() && Array.isArray(keys) ? keys : [];
    localStorage.setItem(NOTICE_KEY, JSON.stringify({ date: today(), keys: [...shown, key] }));
  } catch {}
}

/** How often each phrase has been shown, so unseen ones come first. */
export function seenCounts(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function markSeen(text: string): void {
  try {
    const counts = seenCounts();
    localStorage.setItem(SEEN_KEY, JSON.stringify({ ...counts, [text]: (counts[text] ?? 0) + 1 }));
  } catch {}
}
