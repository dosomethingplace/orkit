# Orkit Tide

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">새 테마. 그대로인 버그.</h3>

![Deep 테마의 Orca. 터미널 뒤로 구릿빛 달과 어두운 물에 비친 달빛이 보인다](images/workspace-deep.png)

[Tide 설치](https://orca.dev/plugins/dosomethingplace.orkit-tide?catalog=community)

터미널과 채팅 뒤로 1분마다 하룻밤이 지나갑니다. 바다에서 떠오른 달이 하늘을 건너 다시 바다로 지고, 물에 비친 달빛도 달을 따라 기울어집니다. Salt에서는 해가 뜨고 집니다. **보려면 Orca의 배경 불투명도를 0.3으로 낮추세요.**

코드는 물가에 놓인 종이 위에 있습니다. Deep은 먹빛 종이에 산호색 키워드와 민트색 문자열을 쓰고, 사이드바와 탭 줄, 터미널은 깊은 바다색입니다. Salt는 따뜻한 종이색 바탕에 짙은 주홍색과 초록색을 쓰고, 둘레의 물은 옅은 민트색입니다. 두 테마에서 같은 문법은 같은 색 계열로 표시됩니다.

![Deep의 달과 Salt의 해가 터미널 글자 뒤 잔잔한 물 위에 떠 있는 모습](images/cover.png)

| 테마 | 앱과 편집기 | 터미널 | 배경 이미지 |
| --- | --- | --- | --- |
| Orkit Tide · Deep | [Deep](themes/dark.json) | [ANSI](terminal/dark.json) | [그림](images/deep-water.png) · [영상](images/deep-water.mp4) |
| Orkit Tide · Salt | [Salt](themes/light.json) | [ANSI](terminal/light.json) | [그림](images/salt-water.png) · [영상](images/salt-water.mp4) |

## 적용 방법

Orca에서 설치하면 두 테마와 터미널 팔레트가 바로 적용됩니다. 명령어나 에이전트로 설치했다면 직접 고르세요.

1. **설정 → 모양**에서 **다크 테마**는 **Orkit Tide · Deep**, **라이트 테마**는 **Orkit Tide · Salt**로 고릅니다.
2. **터미널 테마**에서 같은 이름의 팔레트를 고릅니다.
3. 터미널 설정에서 **배경 불투명도**를 1에서 **0.3**으로 낮춥니다. 1이면 터미널이 물을 완전히 가립니다.

물은 Orca 1.4.254부터, 창이 맨 앞에 있을 때 움직입니다. 이전 버전에서는 멈춘 그림이 나옵니다. 채팅에서는 물이 터미널보다 훨씬 옅게 보입니다.

움직임만 멈추려면 시스템 설정에서 동작 줄이기를 켜세요. 물을 없애려면 **배경 불투명도**를 다시 1로 올리세요. Orca의 **시각 효과 줄이기**나 시스템의 투명도 줄이기를 켜면 그림까지 사라집니다.

Tide에는 테마와 팔레트, 배경 그림만 들어 있습니다. 움직이는 배경에도 코드가 없고 권한이 필요 없습니다.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.ko.md) · [설치](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [플러그인 정의](orca-plugin.json)
