# YUME 0.9.3 · Public alpha

**Apple Silicon Mac · Korean interface · 일본어 대사와 한글 발음**

Download **YUME-0.9.3-macOS-arm64.zip** and **SHA256SUMS**. This is an ad-hoc signed, unnotarized test build. [Installation and verification / 설치와 검증](https://github.com/jihongzzang/YUME/blob/v0.9.3/docs/INSTALL.md)

## New in 0.9.3

- **Every phrase can appear.** 153 of the 354 phrases could never show before. Now about half of Luna's lines follow the weather where there are enough of them, unseen phrases come first, and clicking her uses the phrase pack too.
- **Korean cities are found correctly.** 167 cities and counties, 부산, 대구 and 서울 among them, come from a bundled list. Shared names such as 광주 offer a choice, and a city saved in the wrong place by an older version is corrected.
- **Notices are not lost.** They wait while Luna is hidden or another bubble is up, strong sun is announced on dusty days too, and failed holiday lookups are retried.
- Turning 혼잣말 off now silences the greeting at launch as well.
- Luna keeps her umbrella or pillow while she speaks.
- The settings window fits short displays, and its buttons stay in view.
- Phrases that did not suit the time of day or the weather were retagged or rewritten.

이제 354문장이 모두 나옵니다. 부산·대구처럼 짧은 도시 이름도 제대로 찾고, 루나를 숨긴 동안의 알림은 다시 보일 때 알려 줍니다. 말하는 동안에도 우산을 들고 있습니다.

## Known issues

- **The Japanese phrases and Hangul readings have not been checked by a native speaker (원어민 미검수).** [Corrections are welcome](https://github.com/jihongzzang/YUME/issues).
- When a holiday falls on a weekend, its substitute day may be announced under the holiday's own name.

Air quality figures are model estimates, not station readings, and may differ from official local values. Only Apple Silicon Macs have been tested. Weather is refreshed about every five minutes and may lag local conditions.

Weather and air quality: [Open-Meteo](https://open-meteo.com/), with air quality data from [CAMS](https://atmosphere.copernicus.eu/). Places: [GeoNames](https://www.geonames.org/). Adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Public holidays: [Nager.Date](https://date.nager.at/).

Code is MIT. The bundled Luna pack has [separate noncommercial terms](https://github.com/jihongzzang/YUME/blob/v0.9.3/ASSETS.md); the phrase pack is CC BY-SA 4.0.
