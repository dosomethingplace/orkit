![Orkit — A toolkit for Orca.](assets/brand/horizon.svg)

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">小さな違いに気づく人へ。</h3>

<p align="center">
  <a href="https://orca.dev">Orca</a> は複数のコーディングエージェントを並べて動かせる macOS、Windows、Linux 向けのアプリです。<br>
  Orkit はそこに、テーマとファイルアイコン、エージェントの働きぶりを眺められる海を加えます。
</p>

| [Orkit Tide](plugins/tide/README.ja.md) | [Orkit Reef](plugins/marks/README.ja.md) | [Orkit Pod](plugins/pod/README.ja.md) |
| --- | --- | --- |
| [![ターミナルの文字の背後で、水面に浮かぶ Deep の月と Salt の太陽](plugins/tide/images/cover.png)](plugins/tide/README.ja.md) | [![暗い背景と明るい背景に表示したファイルとフォルダーのアイコン](plugins/marks/images/cover.png)](plugins/marks/README.ja.md) | [<picture><source media="(prefers-reduced-motion: reduce)" srcset="plugins/pod/images/cover.png"><img src="assets/pod.webp" width="1600" alt="Deep と Salt の Orkit Pod。1 頭のシャチが水面でオレンジ色の波紋に囲まれて返事を待ち、ほかのシャチは泳ぎ、2 頭は吹き出しの中で眠っています。"></picture>](plugins/pod/README.ja.md) |
| 1 分ごとに、ターミナルの背後の海から月が昇り、また沈みます。ダークテーマ Deep とライトテーマ Salt。 | Python はウミヘビ、Rust はカニ、Swift はトビウオ。ファイルとフォルダー用の SVG アイコン 94 種類。 | どのエージェントがあなたを待っているかがわかります。エージェントはみなシャチで、あなたの番になると水面に上がります。Pod は見るだけで、何も変更しません。 |
| [Tide をインストール](https://orca.dev/plugins/dosomethingplace.orkit-tide?catalog=community) | [Reef をインストール](https://orca.dev/plugins/dosomethingplace.orkit-marks?catalog=community) | [Pod をインストール](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community) |

## インストール

上のリンクからプラグインのページを開き、**Open in Orca** を押して、Orca で **インストール** を押します。初回はコミュニティカタログを追加するか確認されます。

Tide と Reef はすぐに適用されます。直後に数秒だけ表示される通知の **元に戻す** で以前のテーマに戻せます。あとから変える場合は **設定 → 外観** で選びます。Pod は右サイドバーから開きます。

以前の Orkit をインストールしている場合、今後の更新を受け取るには、削除してからもう一度インストールしてください。[切り替え方](INSTALL.md#switch-from-an-earlier-orkit)

## エージェントにインストールを依頼する

次の文をコーディングエージェントに貼り付けて、使いたいプラグインを選びます。

```text
https://github.com/dosomethingplace/orkit の INSTALL.md に従って Orkit をインストールしてください。
どのプラグインを入れるか、先に私に聞いてください。
```

使いたいプラグインが決まっていれば、名前を指定できます。Tide だけを入れる場合は次のように依頼します。

```text
https://github.com/dosomethingplace/orkit の INSTALL.md に従って Orkit Tide だけをインストールしてください。
```

[手動でインストール](INSTALL.md#manual-installation) · [プラグインカタログ](orca-catalog.json) · [リリース](https://github.com/dosomethingplace/orkit/releases) · [コントリビューションガイド](CONTRIBUTING.md) · [MIT](LICENSE) · [ブランド素材](BRAND.md)
