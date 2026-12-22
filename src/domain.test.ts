import { describe, expect, test } from "bun:test";
import { classifyWeather, pickLine, spriteFor, timeOfDay, type Line } from "./domain";
import pack from "./packs/luna.json";

describe("what Luna looks like", () => {
  test("rain at noon shows the umbrella sprite", () => {
    expect(spriteFor({ weather: classifyWeather(61, 18), time: timeOfDay(12), mood: "idle" })).toBe("rain");
  });
  test("late night beats weather: she is sleepy", () => {
    expect(spriteFor({ weather: "rain", time: timeOfDay(2), mood: "idle" })).toBe("sleepy");
  });
  test("a click makes her happy even at night", () => {
    expect(spriteFor({ weather: "snow", time: "night", mood: "happy" })).toBe("happy");
  });
  test("30°C clear sky reads as hot, 20°C as sunny, overcast as default", () => {
    expect(spriteFor({ weather: classifyWeather(0, 30), time: "day", mood: "idle" })).toBe("hot");
    expect(spriteFor({ weather: classifyWeather(0, 20), time: "day", mood: "idle" })).toBe("sunny");
    expect(spriteFor({ weather: classifyWeather(3, 20), time: "day", mood: "idle" })).toBe("default");
  });
});

describe("what Luna says", () => {
  const lines = pack.lines as Line[];
  test("a line for other weather or another time never shows", () => {
    const scene = { weather: "rain", time: "evening", mood: "idle" } as const;
    for (let i = 0; i < 300; i++) {
      const when = pickLine(lines, scene)!.when;
      expect(when?.weather ?? ["rain"]).toContain("rain");
      expect(when?.time ?? ["evening"]).toContain("evening");
    }
  });
  test("she does not repeat the same line twice in a row", () => {
    const scene = { weather: "unknown", time: "day", mood: "idle" } as const;
    const first = pickLine(lines, scene, () => 0, undefined, () => 0)!;
    const second = pickLine(lines, scene, () => 0, first, () => 0)!;
    expect(second).not.toBe(first);
  });
  test("every line tells a beginner how to read it", () => {
    expect(lines.filter((l) => !l.read?.trim())).toEqual([]);
  });
  test("every sprite state in the pack points at a file name", () => {
    expect(Object.keys(pack.sprites).sort()).toEqual(
      ["default", "happy", "hot", "rain", "sleepy", "snow", "sunny", "talking"],
    );
  });
});

import { cast, character, nextOutfit, wardrobeChoice, AUTO_DAILY, AUTO_CYCLE } from "./wardrobe";
import type { CharacterPack } from "./domain";

test("every bundled pack resolves each sprite state to a transparent PNG and readable dialogue", async () => {
  expect(cast.length).toBeGreaterThan(0);
  for (const p of cast) {
    expect(character(p.id)).toBe(p);
    expect(p.outfitNames.length).toBe(1 + (p.outfits?.length ?? 0));
    expect(p.lines.every(line => line.text && line.read && line.ko)).toBe(true);
    for (const set of [p.sprites, ...(p.outfits ?? [])]) {
      expect(Object.keys(set).sort()).toEqual(["default", "happy", "hot", "rain", "sleepy", "snow", "sunny", "talking"]);
      for (const path of Object.values(set)) {
        const url = new URL(`../public/characters/${p.id}/${path}`, import.meta.url);
        const data = new Uint8Array(await Bun.file(url).slice(0, 26).arrayBuffer());
        expect([...data.slice(0, 4)]).toEqual([137, 80, 78, 71]);
        expect(data[25]).toBe(6);
      }
    }
  }
});

test("unknown character ids fall back to the first pack", () => {
  expect(character("missing").id).toBe(cast[0].id);
});

const single = { id: "solo", name: "Solo", sprites: {}, outfitNames: ["one"], lines: [] } as unknown as CharacterPack;
const full = { ...single, outfitNames: ["a", "b", "c"], outfits: [{}, {}], daily: true } as unknown as CharacterPack;

test("fixed outfits stay on and automatic outfits cycle", () => {
  expect([0,1,2].map(i => nextOutfit(full, i, AUTO_CYCLE))).toEqual([1,2,0]);
  expect([0,1,2].map(i => nextOutfit(full, i, 1))).toEqual([1,1,1]);
});

test("a pack without daily or extra outfits ignores choices it cannot show", () => {
  expect(wardrobeChoice(single, undefined)).toBe(0);
  expect(wardrobeChoice(single, AUTO_DAILY)).toBe(0);
  expect(wardrobeChoice(single, -5)).toBe(0);
  expect(wardrobeChoice(single, AUTO_CYCLE)).toBe(0);
  expect(wardrobeChoice(single, 2)).toBe(0);
  expect(wardrobeChoice(full, undefined)).toBe(AUTO_DAILY);
  expect(wardrobeChoice(full, -5)).toBe(-5);
  expect(wardrobeChoice(full, AUTO_CYCLE)).toBe(AUTO_CYCLE);
  expect(wardrobeChoice(full, 2)).toBe(2);
});

import { dailyLook, everyday } from "./wardrobe";

test("daily schedule follows local clock and daytime conditions", () => {
  const auto = (hour:number, weather="clear", temp=17) => dailyLook(AUTO_DAILY,hour,weather,temp);
  expect([0,5,9,18,22,23].map(h => auto(h))).toEqual(["night","morning","day","evening","bath","night"]);
  expect(auto(12,"rain",3)).toBe("rain");
  expect(auto(12,"clear",8)).toBe("cold");
  expect(auto(12,"hot",31)).toBe("hot");
  expect(auto(12,"snow")).toBe("cold");
  expect(everyday.map((_,i) => dailyLook(-3-i,23,"rain"))).toEqual([...everyday]);
});

test("all daily poses exist for every character", async () => {
  for (const p of cast.filter(p => p.daily)) for (const key of everyday) {
    const file = Bun.file(new URL(`../public/characters/${p.id}/daily/${key}.png`,import.meta.url));
    expect(file.size).toBeGreaterThan(10000);
  }
});

test("notice lines appear only for their notice, and a notice uses only notice lines", () => {
  const mask: Line = { when: { notice: ["air-bad"] }, text: "マスク", read: "마스쿠", ko: "마스크" };
  const hello: Line = { text: "こんにちは", read: "곤니치와", ko: "안녕" };
  const scene = { weather: "clear", time: "day", mood: "idle" } as const;
  expect(pickLine([mask, hello], scene)).toBe(hello);
  expect(pickLine([mask, hello], { ...scene, notice: "air-bad" })).toBe(mask);
  expect(pickLine([mask, hello], { ...scene, notice: "holiday" })).toBeUndefined();
});

import { linesFor } from "./study";
import type { Scene } from "./domain";

const WEATHERS = ["clear", "cloudy", "rain", "snow", "hot", "unknown"] as const;
const TIMES = ["morning", "day", "evening", "night"] as const;
const scenes: Scene[] = WEATHERS.flatMap(weather => TIMES.map(time => ({ weather, time, mood: "idle" as const })));

test("every bundled phrase can be reached, and no scene is stuck on a few lines", () => {
  const all = linesFor(cast[0], "ja");
  const reached = new Set<Line>();
  const drain = (scene: Scene) => {
    const seen = new Map<Line, number>();
    for (let i = 0; i < 1500; i++) {
      const line = pickLine(all, scene, l => seen.get(l) ?? 0);
      if (!line) break;
      seen.set(line, (seen.get(line) ?? 0) + 1);
      reached.add(line);
    }
    return seen.size;
  };
  for (const scene of scenes) expect(drain(scene)).toBeGreaterThan(100);
  for (const notice of ["air-bad", "air-very-bad", "uv-high", "holiday"] as const) drain({ ...scenes[0], notice });
  expect(all.filter(l => !reached.has(l)).map(l => l.text)).toEqual([]);
});

test("in the rain, about half of what she says is about the rain", () => {
  const all = linesFor(cast[0], "ja");
  let rainy = 0;
  for (let i = 0; i < 4000; i++) if (pickLine(all, { weather: "rain", time: "evening", mood: "idle" })!.when?.weather) rainy++;
  expect(rainy / 4000).toBeCloseTo(0.5, 1);
});

test("phrases not seen yet come before ones already shown", () => {
  const a: Line = { text: "a", read: "a", ko: "a" }, b: Line = { text: "b", read: "b", ko: "b" };
  for (let i = 0; i < 20; i++) expect(pickLine([a, b], scenes[0], l => (l === a ? 1 : 0))).toBe(b);
});

test("a handful of weather lines does not dominate a clear evening", () => {
  const all = linesFor(cast[0], "ja");
  const shown = new Map<Line, number>();
  for (let i = 0; i < 4000; i++) {
    const line = pickLine(all, { weather: "clear", time: "evening", mood: "idle" })!;
    shown.set(line, (shown.get(line) ?? 0) + 1);
  }
  expect(Math.max(...shown.values()) / 4000).toBeLessThan(0.12);
});
