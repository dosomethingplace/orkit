# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">全部自動化した。あとは一日中眺めるだけ。</h3>

**Pod は見るだけです。何も変更しません。** 読み取るのは、ワークスペースとエージェントの名前と状態、チャットのタイトルです。ファイルや会話の内容を読むこと、外部に何かを送ること、エージェントを起動したり操作したりすることはありません。

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/cover.png"><img src="https://raw.githubusercontent.com/dosomethingplace/orkit/main/assets/pod.webp" width="1600" alt="Deep と Salt の Orkit Pod。1 頭のシャチが水面でオレンジ色の波紋に囲まれて返事を待ち、ほかのシャチは泳ぎ、2 頭は吹き出しの中で眠っています。"></picture>

[Pod をインストール](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community)

今開いているワークスペースのエージェントが、1 頭ずつシャチになります。作業中なのか、あなたを待っているのかは、海を見ればわかります。Claude Code、Codex、Gemini など、Orca が状態を報告するエージェントはすべて表示されます。

| 海のようす | 意味 |
| --- | --- |
| 群れと一緒に泳ぐ | **作業中**です。新しいシャチは左から泳いできます。 |
| 水面で **?**、オレンジ色の波紋 | あなたの番です。**返答待ち**か**確認待ち**です。 |
| 水面で **!** | Orca が**失敗**を報告しました。 |
| ミント色の波紋が 2 回広がり、消えていく | 作業が終わったところです。 |
| 吹き出しの中で眠る | **完了**しました。作業が再開すると泳ぎ出します。 |

Pod が失敗に気づけるのは、パネルを開いている間だけです。

シャチにカーソルを合わせると、名前、性格、現在のタスクが表示されます。クリックすると、一覧でそのタスクを確認できます。タイトルのないチャットは、シャチの名前で表示されます。一時停止で止まるのはアニメーションだけで、一覧は更新され続けます。システムで動きを減らす設定にしている場合は停止した状態で開き、切り替えるとその選択を覚えます。

同じセッションなら、別のターミナルでも同じシャチが戻ってきます。一覧は Orca のテーマに合わせて表示され、上の 6 言語に対応しています。

等級の横にある背びれが多いほど、珍しいシャチです。コモンはなし、アンコモンは 1 つ、レアは 2 つ、エピックは 3 つ、レジェンドは 4 つ。エピックとレジェンドのシャチは、一度だけ短い登場シーンを見せます。

ヘッダーの手帳ボタンで**図鑑**が開きます。出会えるシャチは 17 種類で、それぞれ最初に出会った 1 頭が残ります。出会ったシャチはこのコンピューターにだけ記録され、Pod を削除すると消えます。

右サイドバーで **Orkit Pod** を開きます。Orca 1.4.313 以降が必要です。Pod は、Orca がネットワーク接続を遮断する隔離されたパネルで動作し、ワークスペースとエージェントの状態を読み取る権限だけを使います。チャットのタイトルは Orca から受け取るもので、会話で使った言葉が含まれることがあります。

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.ja.md) · [インストール](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [権限](orca-plugin.json)
