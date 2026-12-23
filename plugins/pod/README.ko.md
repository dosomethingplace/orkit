# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">전부 자동화하고 하루 종일 구경하기.</h3>

어느 에이전트가 나를 기다리는지 보입니다. 에이전트는 모두 범고래이고, 내 차례가 되면 수면으로 올라오고 일을 마치면 잡니다.

**Pod는 보기만 합니다. 아무것도 바꾸지 않습니다.** 워크스페이스와 에이전트의 이름, 상태, 채팅 제목을 읽습니다. 파일이나 대화 내용을 읽지 않고, 아무것도 외부로 보내지 않으며, 에이전트를 시작하거나 조작하지 않습니다.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/cover.png"><img src="https://raw.githubusercontent.com/dosomethingplace/orkit/main/assets/pod.webp" width="1600" alt="Deep과 Salt의 Orkit Pod. 범고래 한 마리가 수면에서 주황색 물결에 둘러싸여 답을 기다리고, 다른 고래들은 헤엄치고, 두 마리는 말풍선에서 잡니다."></picture>

[Pod 설치](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community)

현재 워크스페이스의 에이전트마다 범고래가 한 마리씩 있습니다. 누가 일하고 누가 나를 기다리는지 바다만 봐도 알 수 있습니다. Claude Code, Codex, Gemini 등 Orca가 상태를 알려 주는 에이전트는 모두 나타납니다.

| 바다에서 | 뜻 |
| --- | --- |
| 무리와 함께 헤엄침 | **작업 중**입니다. 새 고래는 왼쪽에서 들어옵니다. |
| 수면에서 **?**, 주황색 물결 | 내 차례입니다. **응답 대기**나 **확인 대기** 상태입니다. |
| 수면에서 **!** | Orca가 **실패**를 알렸습니다. |
| 민트색 물결 두 번, 서서히 사라짐 | 방금 작업을 마쳤습니다. |
| 말풍선 안에서 잠 | **완료**했습니다. 작업이 다시 시작되면 헤엄쳐 나옵니다. |

Pod는 패널이 열려 있을 때 일어난 실패만 알아챕니다.

고래에 마우스를 올리면 이름과 성격, 지금 하는 작업이 나옵니다. 클릭하면 목록에서 그 작업을 찾아 줍니다. 제목이 없는 채팅은 고래 이름으로 나옵니다. 일시정지해도 목록은 계속 갱신됩니다. 시스템에서 동작 줄이기를 켰다면 멈춘 상태로 열리고, 직접 바꾸면 그 선택을 기억합니다.

같은 세션이면 다른 터미널에서도 같은 고래가 돌아옵니다. 목록은 Orca 테마를 따르고, 위의 여섯 언어를 지원합니다.

등급 옆의 지느러미가 많을수록 드문 고래입니다. 일반은 없고 고급은 하나, 희귀는 둘, 영웅은 셋, 전설은 넷입니다. 영웅과 전설 고래는 딱 한 번, 짧은 등장 장면을 보여 줍니다.

머리줄의 수첩 단추를 누르면 **도감**이 열립니다. 만날 수 있는 고래는 17종이고, 칸마다 처음 만난 고래가 남습니다. 만난 고래는 이 컴퓨터에만 기억하며, Pod를 제거하면 지워집니다.

오른쪽 사이드바에서 **Orkit Pod**를 엽니다. Orca 1.4.313 이상이 필요합니다. Pod는 Orca가 네트워크 접근을 막는 격리된 패널에서 실행되며, 워크스페이스와 에이전트 상태를 읽는 권한만 받습니다. 채팅 제목은 Orca가 알려 주는 것이며, 대화에 쓴 말이 들어 있을 수 있습니다.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.ko.md) · [설치](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [권한](orca-plugin.json)
