![Orkit — A toolkit for Orca.](assets/brand/horizon.svg)

Orkit은 Orca에서 필요한 플러그인만 골라 쓰는 모음입니다. [카탈로그](orca-catalog.json)의 각 항목이 독립적인 플러그인 폴더를 가리킵니다.

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Tide](plugins/tide/images/cover.png) | ![Marks](plugins/marks/images/cover.png) |
| Deep과 Salt 앱 테마, 구문 강조, 터미널 색상 | 파일과 폴더용 SVG 아이콘 41개 |

[미리보기](preview.html)를 로컬에서 브라우저로 열면 두 테마의 코드, 변경 내역, 터미널, 아이콘을 비교할 수 있습니다. 별도 서버가 필요 없으며 Orca 설정은 바뀌지 않습니다.

## 카탈로그에서 설치하기

Orca CLI에서 Orkit 카탈로그를 추가합니다. 이 저장소에는 독립적인 플러그인이 두 개 들어 있어 카탈로그에서 각각 선택할 수 있습니다.

```sh
orca plugin catalog add qpwoei0123/orkit --ref main
```

처음에는 `approval_required`가 표시됩니다. 설치와 자동 업데이트에 사용할 주소가 `https://github.com/qpwoei0123/orkit.git`이고 브랜치가 `main`인지 확인한 뒤, Orca가 출력한 `--approve` 명령을 실행합니다.

원하는 플러그인만 설치하세요.

```sh
orca plugin install qpwoei0123.orkit-tide
orca plugin install qpwoei0123.orkit-marks
```

## 테마 선택하기

- **Settings → Appearance**에서 다크 모드는 **Orkit Tide · Deep**, 라이트 모드는 **Orkit Tide · Salt**를 고릅니다. 터미널은 **Terminal themes**에서 같은 이름을 고릅니다. [Tide 설정](plugins/tide/README.md)
- **Settings → Appearance → Icon theme**에서 **Orkit Marks**를 고릅니다. [Marks 설정](plugins/marks/README.md)

## 로컬에서 개발하기

저장소를 복제하고 수정할 플러그인 폴더만 등록합니다.

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

개발 폴더를 등록하면 파일 변경을 Orca가 다시 읽습니다. 해제하려면 원하는 폴더에 `orca plugin dev unload ./plugins/tide --json` 또는 `orca plugin dev unload ./plugins/marks --json`을 실행합니다.

## 카탈로그 관리

1. 새 플러그인은 `plugins/<이름>/orca-plugin.json`으로 만들고 [카탈로그](orca-catalog.json)에 `id`, `source`, `categories`, 빈 `releases` 배열을 추가합니다. `source.path`는 플러그인 폴더를 가리킵니다. 기존 플러그인 파일을 변경하면 버전을 올립니다.
2. Tide나 Marks의 색상과 아이콘이 바뀌면 `node scripts/preview.mjs`로 미리보기 데이터를 갱신하고 표지 이미지를 확인합니다.
3. 테스트와 플러그인 검증을 마친 뒤 플러그인 파일을 먼저 커밋합니다.
4. `node scripts/catalog.mjs --write`로 [카탈로그](orca-catalog.json)를 갱신합니다. [갱신 스크립트](scripts/catalog.mjs)는 Orca의 `release-entry`로 새 버전의 커밋과 해시를 가져오고, 테마 색상표를 추가합니다. 이전 버전의 커밋과 해시는 유지하고 표지와 아이콘은 최신 버전에만 둡니다. 카탈로그 검증 후 변경분을 별도로 커밋합니다.

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
node scripts/catalog.mjs --check
```

테스트는 저장소 루트의 [tests](tests/)에 있습니다. 두 플러그인은 모두 데이터만 담고 있으며 실행 권한을 요청하지 않습니다.

[브랜드와 로고](assets/brand/) · [색상과 아이콘 테스트](tests/appearance.test.mjs)
