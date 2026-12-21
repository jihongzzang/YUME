import type { CharacterPack } from "./domain";
import luna from "./packs/luna.json";

export const cast = [luna] as CharacterPack[];

export function character(id: string) {
  return cast.find(pack => pack.id === id) ?? cast[0];
}

export function nextOutfit(pack: CharacterPack, current: number, choice: number) {
  const count = 1 + (pack.outfits?.length ?? 0);
  if (choice === -1) return (current + 1) % count;
  return Number.isInteger(choice) && choice >= 0 && choice < count ? choice : 0;
}

export const everyday = ["morning", "day", "evening", "night", "rain", "hot", "cold", "bath"] as const;
export const dailyNames = ["아침 잠옷", "외출복", "커피와 홈웨어", "밤잠옷", "레인코트", "여름옷", "겨울 코트", "샤워 후"];
export const AUTO_DAILY = -2;
export const AUTO_CYCLE = -1;

/** A saved wardrobe choice, narrowed to what this pack can actually show. */
export function wardrobeChoice(pack: CharacterPack, saved: number | undefined) {
  const choice = saved ?? (pack.daily ? AUTO_DAILY : 0);
  if (choice <= AUTO_DAILY) return pack.daily ? choice : 0;
  if (choice === AUTO_CYCLE) return pack.outfits?.length ? choice : 0;
  return nextOutfit(pack, 0, choice);
}

export function dailyLook(choice: number, hour: number, weather: string, temp?: number) {
  if (choice < AUTO_DAILY) return everyday[-3 - choice] ?? "day";
  if (hour >= 23 || hour < 5) return "night";
  if (hour === 22) return "bath";
  if (hour < 9) return "morning";
  if (hour >= 18) return "evening";
  if (weather === "rain") return "rain";
  if (weather === "snow" || (temp !== undefined && temp <= 8)) return "cold";
  if (weather === "hot") return "hot";
  return "day";
}

/** Image URL for a wardrobe choice; daily looks depend on the hour and the weather. */
export function spritePath(id: string, choice: number, classic: string, hour: number, weather: string, temp?: number) {
  return `/characters/${id}/` + (choice <= AUTO_DAILY ? `daily/${dailyLook(choice, hour, weather, temp)}.png` : classic);
}
