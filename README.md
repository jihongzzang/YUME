# YUME

[한국어](README.ko.md) · [Download for Apple Silicon](https://github.com/jihongzzang/YUME/releases/download/v0.9.3/YUME-0.9.3-macOS-arm64.zip) · [Release notes](https://github.com/jihongzzang/YUME/releases/tag/v0.9.3)

A small companion that lives at the bottom of your Mac screen. Luna changes with the weather and the time of day, and a click gets you a short Japanese phrase with a Korean pronunciation guide and translation.

<p align="center"><img src="media/luna-demo.gif" width="600" alt="Luna reacting to sunny, rainy, snowy, hot and night weather with a Japanese line, its Hangul reading and Korean meaning"></p>

<p align="center"><img src="media/luna.png" width="720" alt="Luna in five states: waving on a sunny day, holding an umbrella in the rain, wrapped in a scarf in the snow, yawning at night and cheering after a click"></p>

Weather data by [Open-Meteo](https://open-meteo.com/)

**Public alpha · v0.9.3.** The interface is in Korean. It needs no account, API key or AI model, and the dialogue is scripted. It has been tested on Apple Silicon Macs only. Windows, Linux and Intel Macs are untested.

## Try it

1. Download the ZIP above, unzip it and move YUME to Applications. This alpha is ad-hoc signed and not notarized by Apple. If macOS blocks it, see the [installation notes](docs/INSTALL.md).
2. Luna appears at the bottom right of the screen. Drag her wherever you like.
3. Right-click her to set your city (도시). Seoul is the default.

| Gesture | Result |
| --- | --- |
| Click | A short hop, a heart effect and a Japanese phrase |
| Drag | Move the transparent, always-on-top window |
| Shift-click | Show the current weather and request an update |
| Right-click | City, speech, reading and translation, motion, alert and launch-at-login settings, or quit (종료) |

YUME has no Dock icon. Use its menu bar icon to hide Luna during a screen share, show her again, open settings or quit. She remembers where you left her.

## What Luna does

She picks one of eight sprites from the current state. A click makes her happy for a moment. From 23:00 to 05:00 she gets sleepy. Otherwise the weather decides: sunny, rain, snow, heat (28 °C or more) or a default pose.

The app checks the weather and air quality about every five minutes. When rain or snow starts or stops, a thunderstorm begins, the wind picks up, the temperature drops below zero or jumps by 3 °C, or the chance of rain in the next two hours reaches 60%, she mentions it in a speech bubble. Once a day she also warns about bad air (Korean fine-dust bands), strong midday sun (UV index 6+) and greets you on public holidays, with a Japanese line and the numbers behind it. Alerts appear in the app, not in Notification Center.

Besides Luna's own lines, a pack of 354 everyday Japanese phrases follows the weather and the time of day: greetings, food, travel, shopping and small encouragements. Each phrase has a Hangul reading and a Korean meaning. The pack has not been checked by a native speaker; corrections are welcome in [Issues](https://github.com/jihongzzang/YUME/issues). You can switch the pack off or hide the reading or the meaning in settings. [Add phrases](CONTRIBUTING.md#add-phrases).

## Build locally

On macOS, install Xcode Command Line Tools, stable Rust with Cargo, Node.js 22.12+ with npm, and Bun for tests. See [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```sh
git clone https://github.com/jihongzzang/YUME.git
cd YUME
npm ci
npm test
npm run tauri dev
```

Run `npm run tauri build -- --bundles app` to create `src-tauri/target/release/bundle/macos/YUME.app`. No developer account is needed for a local build.

## Add your own character

A character is a JSON pack in `src/packs/` plus eight transparent PNGs. A pack can also carry extra outfits and a time-and-weather wardrobe. The settings menu only shows what a pack provides. See [CONTRIBUTING](CONTRIBUTING.md#add-a-character).

## Data and licensing

Settings, the daily bubble count and how often each phrase was shown stay on the device. Korean cities come from a bundled list; searching for any other place sends its name to Open-Meteo. While the app runs, weather and air-quality updates send the selected city's coordinates to Open-Meteo about every five minutes, and the holiday check sends the city's country code and year to [Nager.Date](https://date.nager.at/). The app does not use GPS. Weather data may lag actual conditions.

[Open-Meteo](https://open-meteo.com/) and [GeoNames](https://www.geonames.org/) supply data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Air quality contains modified Copernicus Atmosphere Monitoring Service information. Holidays come from [Nager.Date](https://date.nager.at/). YUME groups conditions into sprite states and calculates alerts. The [free API terms](https://open-meteo.com/en/terms) restrict commercial use.

[MIT code](LICENSE) · [Character pack terms](ASSETS.md) · [Third-party notices](docs/THIRD-PARTY.txt) · [Contributing](CONTRIBUTING.md)
