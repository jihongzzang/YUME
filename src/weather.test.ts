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
