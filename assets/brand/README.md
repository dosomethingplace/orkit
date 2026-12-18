# Orkit

![Orkit — A toolkit for Orca.](horizon.svg)

**오르킷**은 Orca를 위한 도구 모음입니다. 손잡이를 올린 범고래가 브랜드 심볼입니다. 수면 위로 올라온 등지느러미와 원형의 해는 카탈로그 표지와 Tide 배경에 반복해서 사용합니다.

## 로고

- [기본 가로형](lockup.svg)은 흰색과 밝은 바탕에, [반전 가로형](lockup-inverse.svg)은 어두운 바탕에 씁니다. 글자를 모두 경로로 그려 폰트가 없어도 모양이 유지됩니다.
- [심볼](symbol.svg)은 투명한 배경에 흑백 형태를 유지합니다. 손잡이 안쪽과 범고래의 흰 무늬를 구별합니다.
- [헤더](horizon.svg)는 1600×520입니다. 로고, 문구, 해와 파도를 한 화면에 담았습니다.

## 색

| 색 | 값 | 쓰임 |
| --- | --- | --- |
| Ink | `#10161C` | Deep 배경, 짙은 글자 |
| Salt | `#FCFAF5` | Salt 편집기 배경 |
| Signal | `#FF6939` | Tide 표지와 Deep의 기본 동작, 커서 |
| Seafoam | `#75DED0` | Reef 표지와 아이콘 배경 |
| Sky | `#82B8FF` | Pod 표지와 아이콘 배경 |

텍스트는 바탕에 맞춰 명도를 조절합니다. 키워드는 [Deep](../../plugins/tide/themes/dark.json)에서 `#FF8157`, [Salt](../../plugins/tide/themes/light.json)에서 `#B33910`입니다.

## 플러그인 이름과 표지

목록 이름은 **Orkit + 짧은 이름**입니다. 변형이 있으면 **Orkit Tide · Deep**처럼 가운데점을 붙입니다. [Tide](../../plugins/tide/images/cover.png)는 등지느러미 하나, [Reef](../../plugins/marks/images/cover.png)는 산호, [Pod](../../plugins/pod/images/cover.png)는 함께 헤엄치는 범고래 세 마리로 구분합니다. 아래에는 다크·라이트 예시를 나란히 배치합니다.

## 편집용 원본

| 플러그인 | 카탈로그 표지 1600×1000 | 아이콘 512×512 | 배경 2560×1440 |
| --- | --- | --- | --- |
| Tide | [표지](artwork/tide-cover.svg) | [아이콘](artwork/tide-icon.svg) | [Deep](artwork/dark-swell.svg) · [Salt](artwork/light-swell.svg) |
| Reef | [표지](artwork/marks-cover.svg) | [아이콘](artwork/marks-icon.svg) | — |
| Pod | [표지](../../plugins/pod/images/cover.png) · [헤더 원본](artwork/pod-cover.svg) | [아이콘](artwork/pod-icon.svg) | — |

표지의 제목과 코드는 수정할 수 있는 텍스트입니다. 배포용 PNG에는 그림과 글자가 모두 포함됩니다. 원본을 변경하면 해당 플러그인의 `images` 폴더에 같은 크기의 PNG를 내보내고 버전을 갱신합니다.

Pod 표지는 기존 SVG의 상단 376px과 실제 패널의 Deep·Salt 화면을 합쳐 만듭니다. 저장소 루트에서 Playwright, Chromium, esbuild를 준비한 뒤 `POD_SHOTS=출력폴더 node scripts/check-pod.cjs`를 실행하면 샘플 세션으로 지정한 폴더에 `pod-cover.png`를 생성합니다. 배포 전 결과를 확인하고 `plugins/pod/images/cover.png`에 복사합니다.
