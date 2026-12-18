# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">全部自動化した。あとは一日中眺めるだけ。</h3>

![状態別のエージェント一覧](images/cover.png)

イルカ 1 頭がエージェント 1 つを表します。イルカかタスクを選ぶと詳細が表示されます。水面の **?** は応答待ち、**!** は作業の停止または Orca が報告した失敗を示します。タスクが完了するとイルカが一度跳ねます。アニメーションを一時停止してもエージェントは動き続けます。

Orca のサイドバーで **Orkit Pod** を開くと、現在のワークスペースが上部に表示されます。応答待ちや作業が止まっているエージェントが先頭に並び、その後に作業中、完了の順で続きます。時刻欄には現在の状態が続いている時間か、作業が完了した時点が表示されます。タイトルがない場合はエージェントの種類と一覧での番号が表示されます。

- **New agent** で Codex、Claude Code、Gemini のいずれかを選びます。必要に応じてタスクを入力し、**Start** を押すとバックグラウンドのターミナルで起動します。使う CLI は事前に Orca で設定してください。
- **Recent** には現在のワークスペースの直近 10 件の履歴から、対応するセッションが表示されます。**Resume** を押すとワークスペースとセッションを再確認してからターミナルを開きます。実行中のセッションは元のターミナルに残ります。

Orca 1.4.313 以降が必要です。[Node.js ワーカー](src/worker.ts)はローカルのユーザーアカウントの権限で実行されます。Pod はワークスペース、エージェントの状態、セッション履歴の読み取りとエージェントの起動に必要な権限を要求します。セッション名にはプロンプトの冒頭が含まれる場合があります。履歴を読み取るのは Recent と Resume を使うときだけです。Pod 自体はプロンプトやセッションデータを保存しません。

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.ja.md) · [インストール](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [権限](orca-plugin.json)
