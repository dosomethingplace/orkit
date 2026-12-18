# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">全部自動化した。あとは一日中眺めるだけ。</h3>

![状態別のエージェント一覧](images/cover.png)

エージェントには、模様も泳ぎ方も違うクジラが 1 頭ずつ付きます。選択すると名前や性格、アクセサリーがわかります。同じセッション ID なら別のターミナルでも同じ相棒が戻ってきます。セッション ID がない場合はターミナル ID を、どちらもない場合は一覧の順番を使います。

イルカ 1 頭がエージェント 1 つを表します。イルカかタスクを選ぶと詳細が表示されます。水面の **?** は応答待ち、**!** は作業の停止または Orca が報告した失敗を示します。タスクが完了するとイルカが一度跳ねます。アニメーションを一時停止してもエージェントは動き続けます。

Orca のサイドバーで **Orkit Pod** を開くと、現在のワークスペースが上部に表示されます。応答待ちや作業が止まっているエージェントが先頭に並び、その後に作業中、完了の順で続きます。時刻欄には現在の状態が続いている時間か、作業が完了した時点が表示されます。タイトルがない場合はエージェントの種類と一覧での番号が表示されます。

Orca 1.4.313 以降が必要です。Pod は隔離されたパネルでワークスペースとエージェントの状態だけを読み取ります。セッション履歴の参照、エージェントの起動、セッションの再開は行いません。

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.ja.md) · [インストール](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [権限](orca-plugin.json)
