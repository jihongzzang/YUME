// Builds src/cities.json, the Korean cities and counties offered before any online search.
// Source: GeoNames KR dump (CC BY 4.0). Usage: bun scripts/cities.ts path/to/KR.txt
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map(r => r.split("\t"));
const REGIONS: Record<string, string> = {
  "01": "제주", "03": "전북", "05": "충북", "06": "강원", "10": "부산", "11": "서울", "12": "인천", "13": "경기",
  "14": "경북", "15": "대구", "16": "전남", "17": "충남", "18": "광주", "19": "대전", "20": "경남", "21": "울산", "22": "세종",
};
const METRO: Record<string, string> = {
  "11": "서울특별시", "10": "부산광역시", "15": "대구광역시", "12": "인천광역시", "18": "광주광역시", "19": "대전광역시", "21": "울산광역시", "22": "세종특별자치시",
};
const round = (v: string) => Math.round(Number(v) * 1e4) / 1e4;

/** [full name, province, latitude, longitude] */
const cities: [string, string, number, number][] = [];
for (const r of rows) {
  // Large cities use the downtown point; the centre of their area can be on a mountain.
  const downtown = r[7] === "PPLC" || r[7] === "PPLA";
  if (downtown && METRO[r[10]]) cities.push([METRO[r[10]], REGIONS[r[10]], round(r[4]), round(r[5])]);
  if (r[7] !== "ADM2") continue;
  const name = r[3].split(",").find(n => /^[가-힣]+[시군]$/.test(n));
  // Gunwi joined Daegu in 2023; the dump still lists it under North Gyeongsang.
  if (name) cities.push([name, name === "군위군" ? "대구" : REGIONS[r[10]], round(r[4]), round(r[5])]);
}
cities.sort((a, b) => a[0].localeCompare(b[0], "ko") || a[1].localeCompare(b[1], "ko"));
writeFileSync(join(import.meta.dir, "../src/cities.json"), "[\n" + cities.map(c => " " + JSON.stringify(c)).join(",\n") + "\n]\n");
console.log(cities.length, "cities");
