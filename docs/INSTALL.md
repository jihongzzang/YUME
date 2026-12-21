# Installing YUME on an Apple Silicon Mac

1. From [Releases](https://github.com/jihongzzang/YUME/releases/tag/v0.9.0), download the arm64 ZIP and SHA256SUMS to the same folder. Use the packaged ZIP, not GitHub’s source archive.
2. In that folder, run `shasum -a 256 -c SHA256SUMS`. Stop if it fails. A matching hash checks file integrity but does not verify a developer identity.
3. Quit any running YUME instance from the menu bar icon or right-click → 종료. Unzip, move YUME.app to Applications and open it. Look at the bottom right of the screen.
4. This build is ad-hoc signed without Apple notarization. If blocked, verify that you trust the source before using the per-app Open Anyway option in System Settings → Privacy & Security. Leave system-wide protections enabled. You can also [build from source](../README.md#build-locally).

Right-click → 저장 saves changes. Escape dismisses the panel. To uninstall, turn off 맥을 켜면 루나도 함께 시작 in settings if you enabled it, then quit and move the application to Trash. WebKit may retain local preferences. No cloud account needs deletion.

# 한국어 설치 안내

1. [릴리스](https://github.com/jihongzzang/YUME/releases/tag/v0.9.0)에서 arm64 ZIP과 SHA256SUMS를 같은 폴더로 받으세요. Source code는 개발용입니다.
2. 해당 폴더에서 `shasum -a 256 -c SHA256SUMS`를 실행해 OK를 확인하세요. 해시 검사는 파일 손상 여부를 확인하며 개발자 신원을 보증하지 않습니다.
3. 기존 앱이 열려 있다면 메뉴 막대 아이콘이나 오른쪽 클릭 → 종료를 누르세요. 압축을 풀고 YUME.app을 응용 프로그램에 옮겨 실행하세요. 화면 오른쪽 아래에 나타납니다.
4. Apple 공증을 받지 않은 빌드입니다. macOS에서 차단하면 출처를 신뢰할 수 있을 때만 시스템 설정 → 개인정보 보호 및 보안에서 해당 앱의 ‘그래도 열기’를 사용하세요. 시스템 전체 보호 기능을 끌 필요는 없습니다.

오른쪽 클릭 → 저장으로 설정을 적용합니다. Esc는 저장하지 않고 닫습니다. 삭제할 때는 설정에서 "맥을 켜면 루나도 함께 시작"을 끄고, 앱을 종료한 다음 휴지통으로 옮기세요. 기기에 WebKit 설정이 남을 수 있습니다.
