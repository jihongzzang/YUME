# YUME 유메

[English](README.md) · [Apple Silicon Mac용 다운로드](https://github.com/jihongzzang/YUME/releases/download/v0.9.3/YUME-0.9.3-macOS-arm64.zip) · [설치 안내](docs/INSTALL.md)

맥 화면 아래쪽에 사는 작은 캐릭터예요. 루나는 날씨와 시간에 따라 모습이 바뀌고, 클릭하면 짧은 일본어 대사를 한글 발음, 뜻과 함께 보여줍니다.

<p align="center"><img src="media/luna-demo.gif" width="600" alt="맑음, 비, 눈, 더위, 밤에 따라 바뀌는 루나와 일본어 대사, 한글 발음, 한국어 뜻"></p>

<p align="center"><img src="media/luna.png" width="720" alt="맑은 날 손 흔드는 루나, 비 오는 날 우산 쓴 루나, 눈 오는 날 목도리 두른 루나, 밤에 하품하는 루나, 클릭에 기뻐하는 루나"></p>

날씨 제공 [Open-Meteo](https://open-meteo.com/)

**v0.9.3 공개 알파** · 한국어 화면 · Apple Silicon Mac에서 확인했습니다. Intel Mac과 Windows, Linux는 검증하지 않았습니다. 계정이나 AI 키 없이, 미리 작성한 대사로 작동합니다.

## 처음 실행하면

압축을 풀고 YUME를 응용 프로그램에 옮겨 실행하세요. Apple 공증을 받지 않은 테스트 빌드라 처음에는 경고가 뜰 수 있습니다. [설치 안내](docs/INSTALL.md)를 참고하세요. 루나가 화면 오른쪽 아래에 나타나면 오른쪽 클릭해서 도시를 정하세요. 기본 도시는 서울입니다.

| 조작 | 기능 |
| --- | --- |
| 클릭 | 가볍게 뛰며 하트와 일본어 한마디 |
| 드래그 | 위치 이동 |
| Shift + 클릭 | 현재 날씨 확인 |
| 오른쪽 클릭 | 도시·말풍선·읽는 법·뜻·움직임·알림·자동 실행 설정 및 종료 |

Dock에는 아이콘이 없습니다. 메뉴 막대 아이콘으로 화면 공유 중에 루나를 숨기거나 다시 보이고, 설정을 열거나 종료할 수 있어요. 루나는 마지막으로 놓아 둔 자리를 기억합니다.

## 루나의 하루

루나는 상황에 따라 그림 8장 중 하나로 바뀝니다. 클릭 직후에는 기뻐하고, 밤 11시부터 새벽 5시까지는 졸려 합니다. 그 밖의 시간에는 날씨를 따릅니다. 맑음, 비, 눈, 더위(28°C 이상), 기본 모습이 있습니다.

루나 대사 외에도 날씨와 시간대에 맞는 일상 일본어 회화 354문장(인사, 음식, 여행, 쇼핑, 응원)이 들어 있습니다. 아직 원어민 검수를 받지 않았으니 틀린 곳은 [Issues](https://github.com/jihongzzang/YUME/issues)로 알려 주세요. 모든 문장에 한글 발음과 뜻이 붙어 있고, 설정의 "배울 문장"에서 끌 수 있습니다. [문장 추가 방법](CONTRIBUTING.md#add-phrases)

날씨와 대기질은 약 5분마다 확인합니다. 비나 눈이 오기 시작하거나 그칠 때, 천둥·번개, 강풍, 영하 진입, 3°C 이상의 급격한 기온 변화, 두 시간 내 강수 확률 60% 이상일 때 말풍선으로 알려줍니다. 미세먼지가 나쁨 이상일 때, 한낮 자외선 지수가 6 이상일 때, 공휴일에는 하루 한 번 일본어 한마디와 수치를 함께 보여 줍니다.

## 직접 실행하기

macOS에 Xcode 명령줄 도구, Rust 안정판과 Cargo, Node.js 22.12 이상과 npm을 준비하세요. 테스트에는 Bun이 필요합니다. [Tauri 개발 환경 안내](https://v2.tauri.app/start/prerequisites/)

```sh
git clone https://github.com/jihongzzang/YUME.git
cd YUME
npm ci
npm test
npm run tauri dev
```

배포용 앱은 `npm run tauri build -- --bundles app`으로 빌드합니다. 결과는 `src-tauri/target/release/bundle/macos/YUME.app`에 생성됩니다.

## 내 캐릭터 넣기

캐릭터는 `src/packs/`의 JSON 파일 하나와 투명 PNG 8장으로 이루어집니다. 의상을 여러 벌 넣거나, 시간과 날씨에 따라 옷을 갈아입는 일상 의상 세트를 넣을 수도 있습니다. 설정 메뉴에는 팩에 들어 있는 항목만 나타납니다. [기여 가이드](CONTRIBUTING.md#add-a-character)를 참고하세요.

## 개인정보와 이용 조건

설정, 하루 말풍선 횟수, 문장별 표시 횟수는 기기에 저장됩니다. 국내 도시는 앱에 든 목록에서 찾고, 그 밖의 도시는 검색할 때 이름을, 날씨·대기질 조회 시 선택한 도시 좌표를 Open-Meteo에, 공휴일 확인 시 국가 코드와 연도를 Nager.Date에 보냅니다. 기기 GPS는 사용하지 않습니다. 날씨는 실제와 시차가 있을 수 있습니다.

[Open-Meteo](https://open-meteo.com/)와 [GeoNames](https://www.geonames.org/)의 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 데이터를 날씨 상태와 알림으로 가공합니다. 대기질 정보에는 Copernicus 대기 모니터링 서비스(CAMS) 데이터가 포함되며, 공휴일은 [Nager.Date](https://date.nager.at/)를 사용합니다. 상업적으로 운영할 경우 [무료 API 조건](https://open-meteo.com/en/terms)을 확인하세요.

[MIT 코드](LICENSE) · [캐릭터 팩 이용 조건](ASSETS.md) · [외부 구성 요소](docs/THIRD-PARTY.txt) · [기여 가이드](CONTRIBUTING.md)
