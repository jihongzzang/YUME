# YUME 0.9.2 · Public alpha

**Apple Silicon Mac · Korean interface · 일본어 대사와 한글 발음**

Download **YUME-0.9.2-macOS-arm64.zip** and **SHA256SUMS**. This is an ad-hoc signed, unnotarized test build. [Installation and verification / 설치와 검증](https://github.com/jihongzzang/YUME/blob/v0.9.2/docs/INSTALL.md)

## New in 0.9.2

- **Air quality notices.** Luna tells you when fine dust in your city is bad or very bad, using the Korean Ministry of Environment bands.
- **UV notices.** A reminder when the UV index is 6 or higher between 10:00 and 16:00.
- **Public holidays.** A greeting on public holidays in your city's country.
- Each notice appears at most once a day, with a Japanese line, its Hangul reading and the measured numbers. One switch in settings turns weather, air and UV notices off, along with holiday greetings.
- Settings now show the current air quality and UV index, and the phrase pack grows to 354 phrases.
- Corrected ten wrong Hangul readings, such as 何ですか (난데스카) and 日焼け止め (히야케도메).

미세먼지가 나쁘거나 자외선이 강한 날, 공휴일에 루나가 일본어 한마디로 알려 줍니다. 같은 알림은 하루에 한 번만 나오고, 설정의 "날씨·미세먼지·자외선 알림"에서 끌 수 있습니다.

## Known issues

- Short Korean city names often match the wrong place. Use the full name, such as 서울특별시, 부산광역시 or 전주시, and check the forecast afterwards. 짧은 도시 이름은 다른 곳으로 잡힐 수 있으니 전체 이름을 넣어 주세요.
- About 150 general phrases in the pack are not shown yet, and clicking Luna uses only her own lines.
- The phrases and readings have not been checked by a native speaker. [Corrections are welcome](https://github.com/jihongzzang/YUME/issues).

Air quality figures are model estimates, not station readings, and may differ from official local values. Only Apple Silicon Macs have been tested. Weather is refreshed about every five minutes and may lag local conditions.

Weather and air quality: [Open-Meteo](https://open-meteo.com/), with air quality data from [CAMS](https://atmosphere.copernicus.eu/). Places: [GeoNames](https://www.geonames.org/). Adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Public holidays: [Nager.Date](https://date.nager.at/).

Code is MIT. The bundled Luna pack has [separate noncommercial terms](https://github.com/jihongzzang/YUME/blob/v0.9.2/ASSETS.md); the phrase pack is CC BY-SA 4.0.
