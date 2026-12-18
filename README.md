![Orkit — A toolkit for Orca.](assets/brand/horizon.svg)

Orkit은 Orca에서 필요한 플러그인만 골라 쓰는 모음입니다. [카탈로그](orca-catalog.json)의 각 항목이 독립적인 플러그인 폴더를 가리킵니다.

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Tide](plugins/tide/images/cover.png) | ![Marks](plugins/marks/images/cover.png) |
| Deep과 Salt 앱 테마, 구문 강조, 터미널 색상 | 파일과 폴더용 SVG 아이콘 41개 |

[미리보기](preview.html)를 로컬에서 브라우저로 열면 두 테마의 코드, 변경 내역, 터미널, 아이콘을 비교할 수 있습니다. 별도 서버가 필요 없으며 Orca 설정은 바뀌지 않습니다.

## 로컬에서 사용하기

Orca 1.4.246 이상에서 사용할 수 있습니다. 저장소 루트에서 원하는 폴더만 등록합니다. 이미 개발 폴더로 등록했다면 설정에서 바로 선택할 수 있습니다.

```sh
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

- **Settings → Appearance**에서 다크 모드는 **Orkit Tide · Deep**, 라이트 모드는 **Orkit Tide · Salt**를 고릅니다. 터미널은 **Terminal themes**에서 같은 이름을 고릅니다. [Tide 설정](plugins/tide/README.md)
- **Settings → Appearance → Icon theme**에서 **Orkit Marks**를 고릅니다. [Marks 설정](plugins/marks/README.md)

개발 폴더를 등록하면 파일 변경을 Orca가 다시 읽습니다. 해제하려면 원하는 폴더에 `orca plugin dev unload ./plugins/tide --json` 또는 `orca plugin dev unload ./plugins/marks --json`을 실행합니다.

## 카탈로그 관리

현재 카탈로그는 **로컬 배포 준비본**입니다. 출처로 지정한 `qpwoei0123/orkit`은 예정 주소입니다. 원격에 카탈로그와 고정된 커밋이 모두 있어야 카탈로그 설치가 가능합니다. 로컬 폴더 등록은 원격 없이 동작합니다.

1. 새 플러그인은 `plugins/<이름>/orca-plugin.json`으로 만듭니다. 기존 항목을 변경하면 해당 플러그인의 버전을 올립니다.
2. Tide나 Marks의 색상과 아이콘이 바뀌면 `node scripts/preview.mjs`로 미리보기 데이터를 갱신하고 표지 이미지를 확인합니다.
3. 아래 검증을 거쳐 플러그인 파일을 먼저 커밋합니다. `orca plugin release-entry ./plugins/tide --json`처럼 각 플러그인에 대해 실행하면 커밋과 콘텐츠 해시가 나옵니다.
4. [카탈로그](orca-catalog.json)에서 `source.path`에 플러그인 하위 경로를 넣고 `releases` 맨 앞에 새 항목을 둡니다. 이전 버전의 커밋은 그대로 둡니다. 카탈로그 검증 후 카탈로그 변경을 별도 커밋합니다.

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
orca plugin validate ./orca-catalog.json --json
```

테스트는 저장소 루트의 [tests](tests/)에 있습니다. 두 플러그인은 모두 데이터만 담고 있으며 실행 권한을 요청하지 않습니다.

[브랜드와 로고](assets/brand/) · [색상과 아이콘 테스트](tests/appearance.test.mjs)
