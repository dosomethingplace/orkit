# Orkit Tide

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">テーマは一新。バグはそのまま。</h3>

![Deep の Orca。ターミナルの背後に銅色の月と、暗い水面に映る月明かりが見える](images/workspace-deep.png)

[Tide をインストール](https://orca.dev/plugins/dosomethingplace.orkit-tide?catalog=community)

ターミナルとチャットの背後で、1 分ごとに一夜が過ぎていきます。月が海から昇り、空を渡ってまた海に沈み、水面に映る月明かりも月を追って傾きます。Salt では太陽です。**表示するには、Orca の背景の不透明度を 0.3 に下げてください。**

コードは水辺に置いた紙の上にあります。Deep は墨色の紙にコーラルのキーワードとミントグリーンの文字列を配し、サイドバーとタブバー、ターミナルを深い海の色にしました。Salt は温かみのある紙の色に朱色と緑を合わせ、まわりの水は淡いミント色です。テーマを切り替えても、同じ構文要素には同系色を使います。

![ターミナルの文字の背後で、水面に浮かぶ Deep の月と Salt の太陽](images/cover.png)

| テーマ | アプリとエディター | ターミナル | 背景画像 |
| --- | --- | --- | --- |
| Orkit Tide · Deep | [Deep](themes/dark.json) | [ANSI](terminal/dark.json) | [画像](images/deep-water.png) · [動画](images/deep-water.mp4) |
| Orkit Tide · Salt | [Salt](themes/light.json) | [ANSI](terminal/light.json) | [画像](images/salt-water.png) · [動画](images/salt-water.mp4) |

## Tide の適用方法

Orca の画面からインストールすると、2 つのテーマとターミナルのパレットがすぐに適用されます。コマンドラインやエージェントでインストールした場合は、自分で選んでください。

1. **設定 → 外観** で、**ダークテーマ** に **Orkit Tide · Deep**、**ライトテーマ** に **Orkit Tide · Salt** を選びます。
2. **ターミナルテーマ** で同じ名前のパレットを選びます。
3. ターミナルの設定で、**背景の不透明度** を 1 から **0.3** に下げます。1 のままではターミナルが水面を完全に隠します。

水面は Orca 1.4.254 以降で、ウィンドウが最前面にある間だけ動きます。それより前のバージョンでは静止画になります。チャットでは、ターミナルよりずっと薄く表示されます。

動きだけを止めるには、システム設定で視差効果や動きを減らす設定をオンにしてください。水面を消すには、**背景の不透明度** を 1 に戻してください。Orca の **視覚効果を減らす** やシステムの透明度を下げる設定をオンにすると、画像も表示されなくなります。

Tide に含まれるのはテーマとパレット、背景の画像と動画だけです。動く背景にもコードは含まれず、権限も必要ありません。

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.ja.md) · [インストール](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [マニフェスト](orca-plugin.json)
