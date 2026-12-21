import { classifyWeather, type Weather } from "./domain";

export interface Place {
  name: string;
  latitude: number;
  longitude: number;
}

/** City search sends the query. Forecasts use city coordinates, never device GPS. */
export async function geocode(city: string): Promise<Place | null> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=1&language=ko&name=${encodeURIComponent(city)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const body: unknown = await res.json();
  const hit = (body as { results?: unknown[] }).results?.[0] as Partial<Place> | undefined;
  if (!hit || typeof hit.latitude !== "number" || typeof hit.longitude !== "number") return null;
  return { name: String(hit.name ?? city), latitude: hit.latitude, longitude: hit.longitude };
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
export function details(place: Place, report: Report | undefined, offline: boolean): string {
  if (!report) return headline(place, report, offline);
  const time = new Date(report.at * 1000).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
  const chance = report.chance === null ? "" : `강수 확률 ${report.chance}% · `;
  return [
    headline(place, report, offline),
    `체감 ${report.feels}° · 습도 ${report.humidity}% · 바람 ${report.wind}km/h`,
    `${chance}${time} 기준${offline ? " · 이전 정보" : ""}`,
  ].join("\n");
}
