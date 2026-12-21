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

import { airLevel, airNotice } from "./weather";
test("air bands follow the Korean standard, worst pollutant wins", () => {
  expect(airLevel(15, 30)).toBe("좋음");
  expect(airLevel(16, 30)).toBe("보통");
  expect(airLevel(36, 10)).toBe("나쁨");
  expect(airLevel(10, 151)).toBe("매우 나쁨");
});
test("bad air beats strong sun, and sun only counts around midday", () => {
  const air = { pm25: 50, pm10: 60, uv: 9, level: airLevel(50, 60) };
  expect(airNotice(air, 12)?.notice).toBe("air-bad");
  const clean = { ...air, pm25: 5, pm10: 10, level: airLevel(5, 10) };
  expect(airNotice(clean, 12)?.notice).toBe("uv-high");
  expect(airNotice(clean, 18)).toBeNull();
  expect(airNotice({ ...clean, uv: 5 }, 12)).toBeNull();
});
