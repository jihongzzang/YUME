import { expect, test } from "bun:test";
import { change, type Report } from "./weather";
const base: Report = {at:100,weather:"clear",temp:15,feels:15,humidity:50,wind:12,chance:10,storm:false};
const next = (patch:Partial<Report>) => ({...base,at:1000,...patch});
test("initial, duplicate, stale and unchanged samples stay quiet", () => {
  for (const old of [undefined,base,next({}),next({at:2000})]) expect(change(old,base)).toBe("");
  expect(change(base,next({}))).toBe("");
});
test("rain, snow and clearing take priority over temperature", () => {
  expect(change(base,next({weather:"rain",temp:5}))).toContain("비가 오기");
  expect(change({...base,weather:"rain"},next({weather:"snow"}))).toContain("눈으로");
  expect(change({...base,weather:"snow"},next({}))).toContain("그쳤");
});
test("forecast, wind, freezing and lightning alert on crossing", () => {
  expect(change(base,next({chance:60}))).toContain("60%");
  expect(change({...base,chance:60},next({chance:80}))).toBe("");
  expect(change(base,next({wind:36}))).toContain("바람");
  expect(change(base,next({temp:-1}))).toContain("0도");
  expect(change(base,next({storm:true}))).toContain("번개");
});

import { airLevel, airNotices, findPlaces, holidayToday } from "./weather";
test("air bands follow the Korean standard, worst pollutant wins", () => {
  expect(airLevel(15, 30)).toBe("좋음");
  expect(airLevel(16, 30)).toBe("보통");
  expect(airLevel(36, 10)).toBe("나쁨");
  expect(airLevel(10, 151)).toBe("매우 나쁨");
});
test("bad air and strong sun are both announced, and sun only counts around midday", () => {
  const air = { pm25: 50, pm10: 60, uv: 9, level: airLevel(50, 60) };
  const kinds = (a: typeof air, hour: number) => airNotices(a, hour).map(n => n.notice);
  expect(kinds(air, 12)).toEqual(["air-bad", "uv-high"]);
  const clean = { ...air, pm25: 5, pm10: 10, level: airLevel(5, 10) };
  expect(kinds(clean, 12)).toEqual(["uv-high"]);
  expect(kinds(clean, 18)).toEqual([]);
  expect(kinds({ ...clean, uv: 5 }, 12)).toEqual([]);
});

import { afterEach } from "bun:test";
import { koreanCities } from "./cities";
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const respond = (...replies: Response[]) => { globalThis.fetch = (async () => replies.shift()!) as unknown as typeof fetch; };

test.each([
  ["서울", 37.57, 126.98], ["부산", 35.1, 129.03], ["대구시", 35.87, 128.6], ["인천", 37.46, 126.71], ["대전", 36.35, 127.38],
  ["울산광역시", 35.54, 129.31], ["세종", 36.59, 127.29], ["제주", 33.44, 126.53], ["수원", 37.28, 127.01], ["강릉", 37.75, 128.88],
  ["전주", 35.83, 127.15], ["포항시", 36.08, 129.37], ["춘천", 37.88, 127.73],
])("%s finds the real city without going online", async (name, lat, lon) => {
  globalThis.fetch = (() => { throw new Error("online"); }) as unknown as typeof fetch;
  const found = await findPlaces(name);
  expect(found).toHaveLength(1);
  expect(found[0].place.latitude).toBeCloseTo(lat, 1);
  expect(found[0].place.longitude).toBeCloseTo(lon, 1);
  expect(found[0].place.country).toBe("KR");
});

test("names shared by two places are offered as a choice", () => {
  expect(koreanCities("광주").map(c => c.label)).toEqual(["광주광역시", "광주시 · 경기"]);
  expect(koreanCities("고성").map(c => c.place.name)).toEqual(["고성군 (강원)", "고성군 (경남)"]);
});

test("other places are searched online, largest first and labelled", async () => {
  respond(Response.json({ results: [
    { name: "파리", admin1: "텍사스", country: "미국", country_code: "US", latitude: 33.7, longitude: -95.6, population: 24000 },
    { name: "파리", admin1: "일드프랑스", country: "프랑스", country_code: "FR", latitude: 48.9, longitude: 2.4, population: 2100000 },
  ] }));
  expect((await findPlaces("파리")).map(c => c.label)).toEqual(["파리 · 일드프랑스 · 프랑스", "파리 · 텍사스 · 미국"]);
});

test("a failed holiday lookup is tried again instead of meaning no holidays", async () => {
  respond(new Response("", { status: 503 }), Response.json([{ date: "2027-01-01", localName: "새해" }]));
  expect(await holidayToday("KR", "2027-01-01")).toBeNull();
  expect(await holidayToday("KR", "2027-01-01")).toBe("새해");
});
