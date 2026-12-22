// Builds src/phrases/<lang>.json from data/phrases/<lang>.tsv.
// Japanese readings come from kuromoji's pronunciation, turned into Hangul.
//   bun scripts/phrases.ts          write the JSON
//   bun scripts/phrases.ts --check  fail if the JSON is out of date
import kuromoji from "kuromoji";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NOTICES, type Line, type Notice, type TimeOfDay, type Weather } from "../src/domain";
import type { PhrasePack } from "../src/study";
import { kanaToHangul } from "./hangul";

const root = join(import.meta.dir, "..");
const WEATHER = new Set<string>(["clear", "cloudy", "rain", "snow", "hot"]);
const TIME = new Set<string>(["morning", "day", "evening", "night"]);


type Tokenizer = { tokenize(text: string): { surface_form: string; pos: string; pronunciation?: string; reading?: string }[] };

export const tokenizer = (): Promise<Tokenizer> =>
  new Promise((resolve, reject) =>
    kuromoji.builder({ dicPath: join(root, "node_modules/kuromoji/dict") }).build((err: Error | null, t: Tokenizer) => (err ? reject(err) : resolve(t))));

const isKana = (s: string) => /^[ぁ-ゖァ-ヺー]+$/.test(s);
const E_ROW = "ケゲセゼテデネヘベペメレエ";

/** Hangul reading of a Japanese sentence, with a space after each particle. */
export function readJapanese(t: Tokenizer, text: string): string {
  const tokens = t.tokenize(text);
  let kana = "";
  tokens.forEach((tok, i) => {
    let pron = tok.pronunciation ?? (isKana(tok.surface_form) ? tok.surface_form : undefined);
    if (tok.pos === "記号" || pron === undefined) {
      if (tok.pos !== "記号" && /\p{Script=Han}/u.test(tok.surface_form)) throw new Error(`No reading for "${tok.surface_form}" in "${text}"`);
      kana += tok.surface_form;
      return;
    }
    // Volitional う after o/u is a long vowel: がんばろう → ガンバロー
    if (tok.pos === "助動詞" && pron === "ウ" && /[オコゴソゾトドノホボポモヨロョウクグスズツヅヌフブプムユルュ]$/.test(kana)) pron = "ー";
    pron = pron.replace(new RegExp(`([${E_ROW}])イ`, "g"), "$1ー");
    kana += pron;
    const next = tokens[i + 1];
    if (tok.pos === "助詞" && next && next.pos !== "記号" && next.pos !== "助詞" && next.pos !== "助動詞") kana += " ";
  });
  return kanaToHangul(kana);
}

function parseWhen(tags: string): Line["when"] {
  if (tags === "*") return undefined;
  const weather: Weather[] = [];
  const time: TimeOfDay[] = [];
  const notice: Notice[] = [];
  for (const tag of tags.split(",")) {
    if (WEATHER.has(tag)) weather.push(tag as Weather);
    else if (TIME.has(tag)) time.push(tag as TimeOfDay);
    else if ((NOTICES as readonly string[]).includes(tag)) notice.push(tag as Notice);
    else throw new Error(`Unknown tag "${tag}"`);
  }
  return { ...(weather.length && { weather }), ...(time.length && { time }), ...(notice.length && { notice }) };
}

export async function build(lang: string): Promise<PhrasePack> {
  const source = readFileSync(join(root, "data/phrases", `${lang}.tsv`), "utf8");
  const meta: Record<string, string> = {};
  const rows: string[][] = [];
  for (const raw of source.split("\n")) {
    const line = raw.trimEnd();
    if (!line) continue;
    const header = line.match(/^# (\w+): (.+)$/);
    if (header) meta[header[1]] = header[2];
    else if (!line.startsWith("#")) rows.push(line.split("\t"));
  }
  const t = lang === "ja" ? await tokenizer() : undefined;
  const seen = new Set<string>();
  const lines = rows.map(([tags, text, ko, read], n) => {
    if (!tags || !text || !ko) throw new Error(`${lang}.tsv row ${n + 1}: expected tags, text and meaning`);
    if (seen.has(text)) throw new Error(`Duplicate phrase: ${text}`);
    seen.add(text);
    const when = parseWhen(tags);
    return { ...(when && { when }), text, read: read || (t ? readJapanese(t, text) : ""), ko };
  });
  return { lang, name: meta.name, license: meta.license, review: meta.review, attribution: meta.attribution, lines };
}

const output = (lang: string) => join(root, "src/phrases", `${lang}.json`);
export const LANGS = ["ja"];

if (import.meta.main) {
  const check = process.argv.includes("--check");
  for (const lang of LANGS) {
    const json = JSON.stringify(await build(lang), null, 1) + "\n";
    if (check) {
      if (readFileSync(output(lang), "utf8") !== json) throw new Error(`src/phrases/${lang}.json is out of date. Run bun scripts/phrases.ts`);
    } else {
      writeFileSync(output(lang), json);
      console.log(`${lang}: ${JSON.parse(json).lines.length} phrases`);
    }
  }
}
