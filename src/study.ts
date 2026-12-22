import type { CharacterPack, Line } from "./domain";
import ja from "./phrases/ja.json";

export interface PhrasePack {
  lang: string;
  name: string;
  license: string;
  attribution: string;
  /** Who has checked the phrases, shown in settings. */
  review: string;
  lines: Line[];
}

/** Language packs built from data/phrases by scripts/phrases.ts. */
export const phrasePacks = [ja] as PhrasePack[];

/** The character's own lines plus the chosen language pack, if any. */
export function linesFor(pack: CharacterPack, lang: string): Line[] {
  return [...pack.lines, ...(phrasePacks.find(p => p.lang === lang)?.lines ?? [])];
}
