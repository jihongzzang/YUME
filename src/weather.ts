import { koreanCities, type Candidate } from "./cities";
import { classifyWeather, type Notice, type Weather } from "./domain";

export interface Place {
  name: string;
  latitude: number;
  longitude: number;
  /** ISO 3166-1 alpha-2 country code, used for public holidays. */
  country?: string;
}

/** Places matching a name, largest first. Korean cities come from the bundled table; the rest are searched online. */
export async function findPlaces(query: string): Promise<Candidate[]> {
  const korean = koreanCities(query);
  if (korean.length) return korean;
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=10&language=ko&name=${encodeURIComponent(query)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`City search failed: ${res.status}`);
  const { results = [] } = await res.json() as { results?: Record<string, unknown>[] };
  const found = new Map<string, Candidate>();
  for (const r of results.sort((a, b) => (Number(b.population) || 0) - (Number(a.population) || 0))) {
    const { name, admin1, country, country_code: code, latitude, longitude } = r;
    if (typeof name !== "string" || typeof latitude !== "number" || typeof longitude !== "number") continue;
    const label = [name, admin1, country].filter((v, i, all) => typeof v === "string" && all.indexOf(v) === i).join(" · ");
    if (!found.has(label)) found.set(label, { label, place: { name, latitude, longitude, ...(typeof code === "string" && { country: code.toUpperCase() }) } });
  }
  return [...found.values()];
}

export interface Report {
  weather: Weather;
  temp: number;
  feels: number;
  humidity: number;
  wind: number;
  at: number;
  chance: number | null;
  storm: boolean;
}

export const labels = {clear:"맑음",cloudy:"흐림",rain:"비",snow:"눈",hot:"더위",unknown:"확인 중"};

export async function currentWeather(place: Place): Promise<Report | null> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(place.latitude), longitude: String(place.longitude),
    current: "temperature_2m,weather_code,apparent_temperature,wind_speed_10m,relative_humidity_2m",
    hourly: "precipitation_probability", forecast_hours: "3", timeformat: "unixtime",
  }).toString();
  try {
    const res = await fetch(url, {signal: AbortSignal.timeout(12000), cache: "no-store"});
    if (!res.ok) return null;
    const {current:c, hourly:h} = await res.json();
    const {temperature_2m:temp, weather_code:code, apparent_temperature:feels,
      wind_speed_10m:wind, relative_humidity_2m:humidity, time:at} = c;
    if (![temp,code,feels,wind,humidity,at].every(Number.isFinite)) return null;
    const chances = (h?.precipitation_probability ?? []).filter((v:unknown,i:number) =>
      Number.isFinite(v) && h.time[i] > at && h.time[i] <= at + 7200);
    return {weather:classifyWeather(code,temp), temp, feels, wind, humidity, at,
      storm: code >= 95, chance: chances.length ? Math.max(...chances) : null};
  } catch { return null; }
}

export function change(old: Report | undefined, now: Report): string {
  if (!old || now.at <= old.at) return "";
  if (now.storm && !old.storm) return "천둥·번개 소식이 있어요";
  const a = old.weather, b = now.weather;
  if (a !== b) {
    if (b === "snow") return a === "rain" ? "비가 눈으로 바뀌었어요" : "눈이 내리기 시작했어요";
    if (b === "rain") return a === "snow" ? "눈이 비로 바뀌었어요" : "비가 오기 시작했어요";
    if (a === "snow") return "눈이 그쳤어요";
    if (a === "rain") return "비가 그쳤어요";
    if (b === "hot") return "기온이 28도 이상으로 올랐어요";
    return b === "clear" ? "하늘이 맑아졌어요" : "날이 흐려졌어요";
  }
  if (now.temp <= 0 && old.temp > 0) return "기온이 0도 이하로 내려갔어요";
  if (now.wind >= 35 && old.wind < 35) return "바람이 강해졌어요";
  if (Math.abs(now.temp-old.temp) >= 3) return now.temp > old.temp ? "기온이 훌쩍 올랐어요" : "기온이 뚝 떨어졌어요";
  if (b !== "rain" && b !== "snow" && old.chance !== null && old.chance < 60 && (now.chance ?? 0) >= 60)
    return `두 시간 내 강수 확률이 최대 ${now.chance}%로 올랐어요`;
  return "";
}

/** "서울 · 비 14°C", or a status while there is no report. */
export function headline(place: Place, report: Report | undefined, offline: boolean): string {
  if (!report) return offline ? "날씨 조회 실패" : "날씨 확인 중…";
  return `${place.name} · ${report.storm ? "뇌우" : labels[report.weather]} ${report.temp}°C`;
}

/** Multi-line conditions shown in settings. */
export function details(place: Place, report: Report | undefined, offline: boolean, air?: Air | null): string {
  if (!report) return headline(place, report, offline);
  const time = new Date(report.at * 1000).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
  const chance = report.chance === null ? "" : `강수 확률 ${report.chance}% · `;
  return [
    headline(place, report, offline),
    `체감 ${report.feels}° · 습도 ${report.humidity}% · 바람 ${report.wind}km/h`,
    air ? `미세먼지 ${air.level} · 자외선 ${air.uv}` : "",
    `${chance}${time} 기준${offline ? " · 이전 정보" : ""}`,
  ].filter(Boolean).join("\n");
}

export type AirLevel = "좋음" | "보통" | "나쁨" | "매우 나쁨";
export interface Air {
  pm25: number;
  pm10: number;
  uv: number;
  level: AirLevel;
}

const AIR_LEVELS: AirLevel[] = ["좋음", "보통", "나쁨", "매우 나쁨"];
/** Korean Ministry of Environment bands; the worse of PM2.5 and PM10 wins. */
export function airLevel(pm25: number, pm10: number): AirLevel {
  const band = (v: number, cuts: number[]) => cuts.filter(c => v > c).length;
  return AIR_LEVELS[Math.max(band(pm25, [15, 35, 75]), band(pm10, [30, 80, 150]))];
}

export async function currentAir(place: Place): Promise<Air | null> {
  const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  url.search = new URLSearchParams({
    latitude: String(place.latitude), longitude: String(place.longitude), current: "pm10,pm2_5,uv_index",
  }).toString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
    if (!res.ok) return null;
    const { pm10, pm2_5: pm25, uv_index: uv } = (await res.json()).current ?? {};
    if (![pm10, pm25, uv].every(Number.isFinite)) return null;
    return { pm25: Math.round(pm25), pm10: Math.round(pm10), uv: Math.round(uv), level: airLevel(pm25, pm10) };
  } catch { return null; }
}

/** The air and sun notices worth announcing now, with the numbers behind them. */
export function airNotices(air: Air, hour: number): { notice: Notice; detail: string }[] {
  const notices: { notice: Notice; detail: string }[] = [];
  if (air.level === "매우 나쁨" || air.level === "나쁨") {
    notices.push({ notice: air.level === "나쁨" ? "air-bad" : "air-very-bad", detail: `미세먼지 ${air.level} · 초미세 ${air.pm25} · 미세 ${air.pm10}㎍/㎥` });
  }
  if (air.uv >= 6 && hour >= 10 && hour < 16) notices.push({ notice: "uv-high", detail: `자외선 지수 ${air.uv} · ${air.uv >= 8 ? "매우 높음" : "높음"}` });
  return notices;
}

const holidayCache = new Map<string, Promise<{ date: string; localName: string }[]>>();
/** Today's public holiday name in the place's country, from Nager.Date. */
export async function holidayToday(country: string | undefined, today: string): Promise<string | null> {
  if (!country) return null;
  const key = `${today.slice(0, 4)}/${country}`;
  if (!holidayCache.has(key)) {
    holidayCache.set(key, fetch(`https://date.nager.at/api/v3/PublicHolidays/${key}`, { signal: AbortSignal.timeout(12000) })
      .then(r => {
        if (r.status === 204 || r.status === 404) return []; // Country not covered.
        if (!r.ok) throw new Error(`Holiday lookup failed: ${r.status}`);
        return r.json();
      })
      .catch(() => { holidayCache.delete(key); return []; }));
  }
  const days = await holidayCache.get(key)!;
  return days.find(d => d.date === today)?.localName ?? null;
}
