# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">전부 자동화하고 하루 종일 구경하기.</h3>

![상태별 에이전트 목록](images/cover.png)

에이전트마다 고유한 픽셀 친구가 생깁니다. 선택하면 이름과 성격, 소품을 볼 수 있어요. 같은 세션 ID로 작업을 재개하면 다른 터미널에서도 같은 친구가 돌아옵니다. 세션 ID가 없으면 터미널 ID를, 둘 다 없으면 목록 순서를 기준으로 정합니다.

돌고래 한 마리가 에이전트 하나입니다. 돌고래나 목록의 작업을 선택하면 상세 정보가 표시됩니다. 수면 위의 **?** 는 응답 대기, **!** 는 진행이 막혔거나 Orca가 실패를 알린 상태입니다. 작업을 마치면 한 번 뛰어오릅니다. 일시정지 버튼을 눌러도 에이전트는 계속 작업합니다.

Orca 사이드바에서 **Orkit Pod**를 열면 현재 워크스페이스가 맨 위에 표시됩니다. 응답을 기다리거나 진행이 막힌 에이전트부터 작업 중, 완료 순으로 보여 줍니다. 시간은 현재 상태가 지속된 시간이나 작업을 마친 시점을 나타냅니다. 제목이 없으면 에이전트 종류와 목록 순서로 구분합니다.

- **New agent**에서 Codex, Claude Code, Gemini 중 하나를 고릅니다. 필요하면 작업 내용을 적고 **Start**를 누르면 백그라운드 터미널에서 시작합니다. 해당 CLI를 먼저 Orca에 설정해 두세요.
- **Recent**에서는 현재 워크스페이스의 최근 기록 10개 중 지원하는 세션을 보여 줍니다. **Resume**을 누르면 워크스페이스와 세션을 다시 확인하고 터미널을 엽니다. 이미 실행 중인 세션은 기존 터미널에 그대로 둡니다.

Orca 1.4.313 이상이 필요합니다. [Node.js 워커](src/worker.ts)는 로컬 사용자 계정의 권한으로 실행됩니다. Pod는 워크스페이스와 에이전트 상태 조회, 세션 기록 조회, 에이전트 실행 권한을 요청합니다. 세션 제목에 프롬프트 앞부분이 포함될 수 있습니다. 기록은 Recent와 Resume을 사용할 때만 조회하며, Pod 자체에는 프롬프트나 세션 데이터를 저장하지 않습니다.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.ko.md) · [설치](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [권한](orca-plugin.json)
