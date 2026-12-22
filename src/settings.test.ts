import { beforeEach, expect, test } from "bun:test";
import { loadSettings, saveSettings } from "./settings";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } as unknown as Storage;
});
const saved = (place: object) => store.set("yume.settings.v1", JSON.stringify({ place }));

test("a city saved in the wrong place by an older version is corrected", () => {
  saved({ name: "대구", latitude: 38.72, longitude: 127.64, country: "KP" });
  expect(loadSettings().place).toMatchObject({ name: "대구", country: "KR", latitude: 35.871 });
});
test("places outside the table and ambiguous names are left alone", () => {
  for (const place of [{ name: "도쿄", latitude: 35.69, longitude: 139.69, country: "JP" }, { name: "광주", latitude: 1, longitude: 2 }]) {
    saved(place);
    expect(loadSettings().place).toEqual(place);
  }
});
test("a place the user picked in this version is never moved", () => {
  const place = { name: "대구", latitude: 38.72, longitude: 127.64, country: "KP" };
  saveSettings({ ...loadSettings(), place });
  expect(loadSettings().place).toEqual(place);
});
