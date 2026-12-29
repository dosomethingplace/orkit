# Orkit 브랜드 가이드

[English](README.md)

![Orkit — A toolkit for Orca.](horizon.svg)

여행 가방 손잡이가 달린 범고래가 Orkit의 심볼입니다. 표지에는 플러그인 이름이 어두운 바다에 서 있습니다. 파일을 어디까지 써도 되는지는 [라이선스](../../BRAND.md)에 정리해 두었습니다.

## 로고

- 밝은 배경과 브랜드 색 위에는 [검은 로고](lockup.svg), 어두운 배경에는 [반전 로고](lockup-inverse.svg)를 씁니다. [심볼](symbol.svg)만 쓸 때는 밝은 배경에 둡니다.
- 로고 둘레에는 i의 점 하나만큼, 대략 로고 높이의 5분의 1을 비워 둡니다.
- 로고 높이는 20px 이상으로 합니다. 더 작아야 한다면 심볼만 씁니다.
- 로고는 순수한 검정과 흰색입니다. 색을 바꾸거나 외곽선을 두르거나 기울이거나 다시 그리지 않습니다.

## 색

| 이름 | 값 | 짙은 색 | 쓰는 곳 |
| --- | --- | --- | --- |
| Ink | `#080D11` | | 그림 속 검정, 표지의 플러그인 이름 |
| Pearl | `#FBF8EF` | | 그림 속 흰색, 헤더 배경 |
| Deep | `#0C1116` | | 코드와 문서가 놓이는 어두운 종이 |
| Salt | `#FFFDF8` | | 코드와 문서가 놓이는 밝은 종이 |
| Deep 물 | `#041E33` | | 어두운 종이를 둘러싼 사이드바, 탭 줄, 터미널 |
| Salt 물 | `#DAF9F2` | | 밝은 종이를 둘러싼 사이드바, 탭 줄, 터미널 |
| Signal | `#FF6939` | `#D3461F` | Tide |
| Seafoam | `#75DED0` | `#169F98` | Reef |
| Sky | `#82B8FF` | `#3472BD` | Pod |

짙은 색은 뒤쪽 언덕과 범고래에 씁니다. 테마와 아이콘에서는 잘 보이도록 색을 조금 조절해도 됩니다. 예를 들어 키워드는 Deep에서 `#FF8559`, Salt에서 `#A62C00`입니다.

### 함께 쓰는 역할 색

Tide, Reef, Pod는 같은 뜻에 같은 색을 씁니다. 값은 Tide 테마가 정하며, 이 표와 테마의 값이 다르면 `npm test`가 실패합니다.

| 역할 | Deep | Salt | 쓰는 곳 |
| --- | --- | --- | --- |
| 지금 여기 | `#5A2917` | `#FFD3BD` | Tide의 열린 탭과 현재 작업공간을 채우는 면 |
| 확인 필요 | `#FF8157` | `#B33910` | Pod의 제목, Tide의 주황 |
| 실패 | `#FF8990` | `#AC263B` | Pod의 실패한 에이전트와 오류 문구와 ‘!’ 배지, Tide의 삭제된 파일과 줄 |
| 작업 중 | `#8FC4FF` | `#155FA6` | Pod의 제목, Tide의 파랑 |
| 완료 | `#74D7D4` | `#006C72` | Pod의 제목, Tide의 링크와 청록 |
| 포커스 | `#FF8157` | `#B33910` | Tide와 Pod에서 키보드가 놓인 항목의 테두리 |
| 선택 | `#09364C` | `#C4F2E8` | Tide와 Pod에서 고르거나 가리킨 줄 |

- 주황은 모양으로 뜻을 나눕니다. 옅은 면은 지금 여기, 테두리는 키보드 위치, 글자는 확인 필요입니다. 현재 작업공간은 옅은 면에 주황 테두리를 함께 씁니다. 코드 색에는 이 규칙을 적용하지 않습니다.
- 상태를 나타내는 초록은 Tide의 추가와 Reef의 테스트에만 씁니다. 완료는 청록입니다.
- Pod의 물 위 그림은 예외입니다. ‘?’ 배지와 물결, 거품은 고유한 색을 그대로 씁니다.

## 글자

플러그인 이름과 Deep·Salt 라벨은 [Figtree](https://fonts.google.com/specimen/Figtree) ExtraBold입니다. 로고 글자와 어울리도록 자간을 좁힙니다. 헤더 문구는 Figtree SemiBold입니다. 둘 다 패스로 변환해 넣기 때문에 어디서 열어도 모양이 같고, 폰트 파일을 저장소에 둘 필요도 없습니다. 코드 예시는 Menlo 텍스트로 남겨 둡니다.

## 표지와 아이콘

- 플러그인 이름은 **Orkit** 뒤에 짧은 단어 하나를 붙입니다. 변형은 **Orkit Tide · Deep**처럼 가운뎃점으로 잇습니다.
- 표지는 플러그인 이름으로 만든 한 장면입니다. 이름이 어두운 바다에 서 있습니다. Tide는 i의 점이 달이고, Reef는 글자 위에 아이콘 속 생물이 앉아 있고, Pod는 d의 기둥이 범고래의 등지느러미입니다. 다른 글이나 화면은 넣지 않습니다.
- 소개 그림은 한 장에 한마디만 제목으로 씁니다. 제목은 늘 왼쪽 위 같은 자리에 두고, 그 아래 폭 1440px 화면이 바닥까지 이어집니다. 줄이나 글자를 가장자리에서 자르지 않습니다.
- 표지는 Orca의 목록 대부분에서 쓰는 폭 64px와 orca.dev에서 쓰는 폭 295px로 줄여서도 봅니다. 소개 그림의 제목은 폭 240px에서도 읽혀야 합니다. 그림은 적게, 크게 넣습니다.
- 카탈로그 아이콘은 플러그인 색 위에 가방 범고래를 올립니다.

### Reef 아이콘

Reef 아이콘은 16칸 격자 위에 평평한 도형으로 그립니다. Orca 파일 트리에 나오는 크기인 12px로, Deep 물과 Salt 물 위에서 모두 보고 판단합니다.

- 이름이나 쓰임새에서 바다 생물이나 또렷한 물건 하나가 떠오르면 그림으로 그립니다. Rust는 꽃게, 셸 스크립트는 가리비, PowerShell은 고둥, Nim은 왕관입니다.
- 떠오르지 않으면 이름표를 씁니다. 등지느러미가 솟은 조각에 TS, GO, ELM처럼 글자를 한 개에서 세 개까지 넣습니다. 색은 되도록 그 언어의 색에서 가져오고, 글자가 비슷한 이름표끼리는 색으로 구분합니다.
- 공식 로고를 따라 그리지 않습니다. 로고와 나란히 놓고 크게도, 12px로도 봅니다. 로고가 먼저 떠오르면 다른 그림으로 바꿉니다.
- 널리 쓰는 언어마다 아이콘을 따로 둡니다. 다만 파일의 쓰임새가 먼저라서 테스트, 설정, 잠금 파일은 언어가 달라도 같은 아이콘입니다.
- 폴더는 지느러미가 있는 같은 모양을 쓰고 색으로 구분합니다. 에이전트 폴더와 도구 폴더에만 지느러미 대신 반짝임과 톱니를 넣습니다. 열렸는지는 파일 트리의 화살표가 보여 주므로 열린 폴더는 따로 그리지 않습니다. Reef가 모르는 파일은 지느러미가 그려진 문서로 표시합니다.
- 새 아이콘의 주된 색은 두 물색 위에서 모두 대비가 3:1 이상이어야 합니다.

## 원본과 내보내기

| | 원본 | 결과물 |
| --- | --- | --- |
| Tide 표지 | [tide-cover.svg](artwork/tide-cover.svg) | [cover.png](../../plugins/tide/images/cover.png), 1600×1000 |
| Reef 표지 | [marks-cover.svg](artwork/marks-cover.svg) | [cover.png](../../plugins/marks/images/cover.png), 1600×1000 |
| Pod 표지 | [pod-cover.svg](artwork/pod-cover.svg) | [cover.png](../../plugins/pod/images/cover.png), 1600×1000 |
| 카탈로그 아이콘 | [Tide](artwork/tide-icon.svg) · [Reef](artwork/marks-icon.svg) · [Pod](artwork/pod-icon.svg) | 각 플러그인의 `images/icon.png`, 512×512 |
| Tide 배경 | 테마 색으로 그리는 [render-tide.cjs](../../scripts/render-tide.cjs) | Deep [그림](../../plugins/tide/images/deep-water.png)과 [영상](../../plugins/tide/images/deep-water.mp4) · Salt [그림](../../plugins/tide/images/salt-water.png)과 [영상](../../plugins/tide/images/salt-water.mp4), 1920×1200과 1440×900 |
| 링크 미리보기 | [social.svg](artwork/social.svg) | [social.png](social.png), 1280×640 |

표지 세 장은 [shoot-listing.cjs](../../scripts/shoot-listing.cjs)가 내보냅니다. 아이콘과 링크 미리보기는 Menlo가 들어 있는 macOS에서 내보냅니다. `CHROME_BIN`에 Chromium 실행 파일 경로를 넣고 저장소 루트에서 아래 명령을 실행합니다. 크기와 경로는 파일에 맞게 바꿉니다.

```sh
"$CHROME_BIN" --headless --hide-scrollbars --window-size=1280,640 \
  --screenshot="$PWD/assets/brand/social.png" \
  "file://$PWD/assets/brand/artwork/social.svg"
```

내보낸 이미지는 배포하기 전에 꼭 눈으로 확인하고, 해당 플러그인의 버전을 올립니다. 링크 미리보기 이미지는 GitHub 저장소 설정에서 직접 올려야 합니다.
