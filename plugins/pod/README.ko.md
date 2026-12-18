# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">전부 자동화하고 하루 종일 구경하기.</h3>

![상태별 에이전트 목록](images/cover.png)

에이전트마다 무늬와 헤엄치는 모습이 다른 고래가 한 마리씩 생깁니다. 선택하면 이름과 성격, 소품을 볼 수 있어요. 같은 세션 ID로 작업을 재개하면 다른 터미널에서도 같은 친구가 돌아옵니다. 세션 ID가 없으면 터미널 ID를, 둘 다 없으면 목록 순서를 기준으로 정합니다.

새로 합류한 고래는 왼쪽에서 들어와 무리와 함께 오른쪽으로 헤엄칩니다. 응답을 기다리면 수면 가까이에서 **?** 를 띄우고, 진행이 막히거나 Orca가 실패를 알리면 **!** 를 띄운 채 조금 뒤처집니다. 작업을 마친 고래는 한 번 뛰어오른 뒤 화면 밖으로 나가요. 완료한 작업은 목록에 남습니다. 고래나 작업을 선택하면 상세 정보를 볼 수 있고, 일시정지는 애니메이션에만 적용됩니다.

Orca 사이드바에서 **Orkit Pod**를 열면 현재 워크스페이스가 맨 위에 표시됩니다. 응답을 기다리거나 진행이 막힌 에이전트부터 작업 중, 완료 순으로 보여 줍니다. 시간은 현재 상태가 지속된 시간이나 작업을 마친 시점을 나타냅니다. 제목이 없으면 에이전트 종류와 목록 순서로 구분합니다.

Orca 1.4.313 이상이 필요합니다. Pod는 격리된 패널에서 워크스페이스와 에이전트 상태만 읽습니다. 세션 기록을 조회하거나 에이전트를 실행하거나 세션을 재개하지 않습니다.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.ko.md) · [설치](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [권한](orca-plugin.json)
