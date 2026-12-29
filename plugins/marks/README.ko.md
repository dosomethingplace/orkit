# Orkit Reef

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">난장판에도 좋은 아이콘은 필요하다.</h3>

![어두운 바다에 선 Reef 글자. 글자 위에 꽃게와 바다뱀이 앉아 있고 날치가 뛰어오른다](images/cover.png)

[Reef 설치](https://orca.dev/plugins/dosomethingplace.orkit-marks?catalog=community)

Python은 바다뱀, Rust는 꽃게, Swift는 날치입니다. 16×16 그리드에 그린 SVG 아이콘 94개를 파일 이름 105개, 확장자 325개, 폴더 이름 80개에 연결했습니다. 밝은 화면과 어두운 화면에서 같은 아이콘을 씁니다.

널리 쓰는 언어마다 아이콘이 다릅니다. Rust는 꽃게, Swift는 날치처럼 바다 생물로 그린 것도 있고, TypeScript와 Go처럼 지느러미 달린 이름표에 글자를 넣은 것도 있습니다. 폴더는 열어도 아이콘이 바뀌지 않고, 열렸는지는 옆의 화살표로 알 수 있습니다.

| 대상 | 아이콘 |
| --- | --- |
| `orca-plugin.json`, `orca-catalog.json` | [Orkit 심볼](icons/orkit.svg) |
| `tide.ts`, `tide.test.ts` | [TypeScript](icons/ts.svg) · [테스트](icons/test.svg) |
| `tide.rs`, `tide.py`, `tide.swift` | [Rust](icons/rust.svg) · [Python](icons/python.svg) · [Swift](icons/swift.svg) |
| `src`, `lib`, `components` | [소스 폴더](icons/source.svg) |
| `node_modules`, `dist`, `build` | [자동 생성 폴더](icons/quiet.svg) |
| 그 외 파일과 폴더 | [파일](icons/file.svg) · [폴더](icons/folder.svg) |

Orca에서 설치하면 바로 적용됩니다. 명령어나 에이전트로 설치했다면 **설정 → 모양 → 아이콘 테마**에서 **Orkit Reef**를 고릅니다. Tide 없이도 쓸 수 있습니다.

예전 이름이 Marks여서 플러그인 ID는 `orkit-marks`, 아이콘 테마 ID는 `marks`입니다.

[전체 매핑](icons/theme.json)

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.ko.md) · [설치](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [플러그인 정의](orca-plugin.json)
