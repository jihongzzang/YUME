// Katakana pronunciation → Hangul reading for Korean beginners.
// Follows how Korean learners usually write Japanese sounds: ka → 카, tsu → 츠,
// long vowels as "-", small tsu as a ㅅ final and ん as ㄴ/ㅁ/ㅇ by the next sound.

const ROWS: Record<string, [string, string]> = {
  // consonant initial (Hangul jamo index) and the five vowels
  "": ["ㅇ", "アイウエオ"], k: ["ㅋ", "カキクケコ"], g: ["ㄱ", "ガギグゲゴ"],
  s: ["ㅅ", "サシスセソ"], z: ["ㅈ", "ザジズゼゾ"], t: ["ㅌ", "タチツテト"],
  d: ["ㄷ", "ダヂヅデド"], n: ["ㄴ", "ナニヌネノ"], h: ["ㅎ", "ハヒフヘホ"],
  b: ["ㅂ", "バビブベボ"], p: ["ㅍ", "パピプペポ"], m: ["ㅁ", "マミムメモ"],
  r: ["ㄹ", "ラリルレロ"],
};
const INITIALS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const MEDIALS = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const FINALS = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ"];
const VOWELS = ["ㅏ", "ㅣ", "ㅜ", "ㅔ", "ㅗ"];

const syllable = (i: string, m: string, f = "") =>
  String.fromCharCode(0xac00 + (INITIALS.indexOf(i) * 21 + MEDIALS.indexOf(m)) * 28 + FINALS.indexOf(f));

const MORA = new Map<string, string>();
for (const [, [initial, kana]] of Object.entries(ROWS)) {
  [...kana].forEach((k, v) => MORA.set(k, syllable(initial, VOWELS[v])));
}
const set = (pairs: string) => {
  for (const pair of pairs.trim().split(/\s+/)) MORA.set(pair.split("=")[0], pair.split("=")[1]);
};
set(`シ=시 チ=치 ツ=츠 ジ=지 ヂ=지 ズ=즈 ヅ=즈 ス=스 フ=후 ヤ=야 ユ=유 ヨ=요 ワ=와 ヲ=오 ヴ=부
  ァ=아 ィ=이 ゥ=우 ェ=에 ォ=오 ャ=야 ュ=유 ョ=요 ヮ=와`);
// Palatalised and foreign combinations.
const Y = { "ャ": ["ㅑ"], "ュ": ["ㅠ"], "ョ": ["ㅛ"] } as const;
for (const [base, initial] of [["キ", "ㅋ"], ["ギ", "ㄱ"], ["ニ", "ㄴ"], ["ヒ", "ㅎ"], ["ビ", "ㅂ"], ["ピ", "ㅍ"], ["ミ", "ㅁ"], ["リ", "ㄹ"]]) {
  for (const [small, [medial]] of Object.entries(Y)) MORA.set(base + small, syllable(initial, medial));
}
set(`ファ=화 シャ=샤 シュ=슈 ショ=쇼 シェ=셰 ジャ=자 ジュ=주 ジョ=조 ジェ=제 チャ=차 チュ=추 チョ=초 チェ=체
  ヂャ=자 ヂュ=주 ヂョ=조 フィ=피 フェ=페 フォ=포 ティ=티 ディ=디 トゥ=투 ドゥ=두 デュ=듀
  ウィ=위 ウェ=웨 ウォ=워 ヴァ=바 ヴィ=비 ヴェ=베 ヴォ=보 イェ=예 ツァ=차 ツェ=체 クァ=콰 グァ=과`);

const PUNCT: Record<string, string> = { "。": ". ", "、": ", ", "！": "! ", "？": "? ", "…": "…", "・": " ", "「": "", "」": "", "　": " ", "〜": "~", "ー": "-" };

function addFinal(text: string, final: string): string {
  const last = text.charCodeAt(text.length - 1) - 0xac00;
  if (last < 0 || last >= 11172 || last % 28 !== 0) return text + (final === "ㅅ" ? "" : "ㄴ");
  return text.slice(0, -1) + String.fromCharCode(0xac00 + last + FINALS.indexOf(final));
}

/** ん before the next mora: ㅁ before m/b/p, ㅇ before k/g, vowels and at the end, else ㄴ. */
function nasalFor(next: string | undefined): string {
  if (!next) return "ㅇ";
  if ("マミムメモバビブベボパピプペポ".includes(next)) return "ㅁ";
  if ("カキクケコガギグゲゴアイウエオヤユヨワヲ".includes(next)) return "ㅇ";
  if (/[ァ-ヴ]/.test(next)) return "ㄴ";
  return "ㅇ";
}

export function kanaToHangul(kana: string): string {
  const s = kana.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const pair = s.slice(i, i + 2);
    if (c === "ッ") {
      out = /[가-힣]$/.test(out) && /[ァ-ヴ]/.test(s[i + 1] ?? "") ? addFinal(out, "ㅅ") : out;
      continue;
    }
    if (c === "ン") {
      out = /[가-힣]$/.test(out) ? addFinal(out, nasalFor(s[i + 1])) : out + "응";
      continue;
    }
    if (MORA.has(pair)) {
      out += MORA.get(pair);
      i++;
    } else if (MORA.has(c)) {
      out += MORA.get(c);
    } else {
      out += PUNCT[c] ?? c;
    }
  }
  return out.replace(/ +/g, " ").replace(/ ([.,!?…])/g, "$1").trim();
}
