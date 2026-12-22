import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { kanaToHangul } from "./hangul";
import { build, LANGS, readJapanese, tokenizer } from "./phrases";

describe("Hangul readings", () => {
  test.each([
    ["キョーモ ガンバローネ！", "쿄-모 감바로-네!"],
    ["コンバンワ", "콤방와"],
    ["イー テンキダネ", "이- 텡키다네"],
    ["アメダネ。カサ、モッタ？", "아메다네. 카사, 못타?"],
    ["チョット", "촛토"],
    ["ホンヲ", "홍오"],
    ["シンブン", "심붕"],
    ["センパイ", "셈파이"],
  ])("%s → %s", (kana, hangul) => expect(kanaToHangul(kana)).toBe(hangul));

  test("particles are read as spoken and followed by a space", async () => {
    const t = await tokenizer();
    expect(readJapanese(t, "今日は雨だね。傘、持った？")).toBe("쿄-와 아메다네. 카사, 못타?");
    expect(readJapanese(t, "東京へ行きたい")).toBe("토-쿄-에 이키타이");
    expect(readJapanese(t, "午後もがんばろう！")).toBe("고고모 감바로-!");
  });
});

describe("language packs", () => {
  test.each(LANGS)("src/phrases/%s.json matches its source table", async lang => {
    const committed = readFileSync(join(import.meta.dir, `../src/phrases/${lang}.json`), "utf8");
    expect(JSON.stringify(await build(lang), null, 1) + "\n").toBe(committed);
  });

  test.each(LANGS)("every %s phrase has text, a reading and a meaning", async lang => {
    const pack = await build(lang);
    expect(pack.license).toBeTruthy();
    expect(pack.review).toBeTruthy();
    expect(pack.lines.filter(l => !l.text || !l.read || !l.ko || /[ぁ-ゖァ-ヺ一-龯]/.test(l.read))).toEqual([]);
  });
});
