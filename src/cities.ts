import table from "./cities.json";
import type { Place } from "./weather";

export interface Candidate { place: Place; label: string }

const cities = table as [string, string, number, number][];
const short = (name: string) => name.replace(/(특별자치시|특별시|광역시|시|군)$/, "");
const count = (match: (c: (typeof cities)[number]) => boolean) => cities.filter(match).length;

/** Korean cities and counties by full or everyday name: 부산, 부산시 and 부산광역시 all match. */
export function koreanCities(query: string): Candidate[] {
  const q = query.replace(/\s/g, "");
  return cities.filter(([name]) => q === name || q === short(name) || q === short(name) + "시" && /특별|광역/.test(name))
    .map(([name, region, latitude, longitude]) => {
      const unique = count(([n]) => short(n) === short(name)) === 1;
      const shown = unique ? short(name) : count(([n]) => n === name) === 1 ? name : `${name} (${region})`;
      const label = /특별|광역/.test(name) ? name : `${name} · ${region}`;
      return { label, place: { name: shown, latitude, longitude, country: "KR" } };
    });
}
