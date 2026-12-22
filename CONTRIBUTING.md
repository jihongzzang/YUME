# Contributing to YUME

Try a small change first. A corrected reading, a reproducible bug report or a fix to a weather transition is welcome. English and Korean are both fine.

## Run and verify

Follow the [developer setup](README.md#build-locally). Run `npm test`, `npm run build` and `cargo check --locked --manifest-path src-tauri/Cargo.toml`. For visual changes run `npm run tauri dev`, then check the full and close-up views, a click, Shift-click and settings. Crop private content out of screenshots.

## Edit a line

Open [Luna’s pack](src/packs/luna.json). Each entry in `lines` has Japanese text, a Hangul reading and a Korean meaning. Conditions are optional.

```json
{"when":{"weather":["rain"]},"text":"雨だね。","read":"아메다네.","ko":"비 오네."}
```

A line shows only when its tags fit. About half of the bubbles are weather lines, a quarter time-of-day lines and a quarter untagged ones, and lines not seen yet come first. Optional `reactions` replace the usual lines on click. For a quick preview, run `npm run dev` and open [a rainy afternoon](http://localhost:1420/?weather=rain&hour=14). Window dragging and quitting require the native app.

## Add phrases

Learning phrases live in `data/phrases/<lang>.tsv`, one per line: situation tags, the phrase, the Korean meaning and an optional reading. Tags are weather (`clear`, `cloudy`, `rain`, `snow`, `hot`) and time (`morning`, `day`, `evening`, `night`), comma separated, or `*` for any time.

```tsv
rain,night	雨の音を聞きながら寝よう。	빗소리 들으면서 자자.
```

Run `bun scripts/phrases.ts` to regenerate `src/phrases/<lang>.json`. For Japanese the Hangul reading is generated automatically. Check it, and when it is wrong (kanji with several readings, は read as a particle), add the correct reading as a fourth column. Keep phrases short, natural and useful for beginners. Phrases are CC BY-SA 4.0, so only add text you wrote or may share under that license.

## Add a character

1. Copy [Luna's pack](src/packs/luna.json) to `src/packs/<id>.json`. Change the ID, name, outfit name and dialogue.
2. Put eight transparent PNGs under `public/characters/<id>/sprites/`: default, sunny, rain, snow, hot, sleepy, happy and talking. Keep the same canvas size, position and scale across all eight so only the expression, pose and props change.
3. Optional extras. The settings menu shows only what a pack provides.
   - **More outfits:** add `outfits`, a list of extra sprite sets with the same eight keys, and one name per outfit in `outfitNames` (the first name belongs to `sprites`). With two or more outfits an automatic rotation option appears.
   - **Click sparks:** set `"accent": { "symbol": "♥", "color": "#ff85b7" }` to choose the symbol and color that fly out on a click.
   - **Time-and-weather wardrobe:** set `"daily": true` and add `daily/morning.png`, `day`, `evening`, `night`, `rain`, `hot`, `cold` and `bath` under `public/characters/<id>/`.
4. Import the pack and add it to `cast` in [wardrobe.ts](src/wardrobe.ts). Run `npm test`. The tests check that every sprite the pack names exists and is a transparent PNG.

Keep characters clearly adult and non-sexual: no nudity, lingerie, emphasized cleavage or suggestive poses. No real people and no characters from other franchises.

Submit a focused pull request describing what changed, how you tested it and the source of any art. Only include material you may distribute under the applicable [code](LICENSE) or [asset](ASSETS.md) terms. Do not attach credentials, private recordings or build outputs.

## 한국어

한국어 이슈와 PR도 환영합니다. 대사 수정은 `src/packs/`의 일본어·발음·뜻을 함께 확인해 주세요. 버그 제보에는 macOS 버전, 재현 순서, 기대한 결과와 실제 결과를 적어 주세요. 그림은 배포 권한과 출처를 명시하고 화면 캡처에서 개인 정보를 가려 주세요.
