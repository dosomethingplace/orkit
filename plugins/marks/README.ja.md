# Orkit Reef

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">散らかったフォルダーにだって、いいアイコンを。</h3>

![暗い海に立つ Reef の文字。カニとウミヘビが文字に乗り、トビウオが跳ねている](images/cover.png)

[Reef をインストール](https://orca.dev/plugins/dosomethingplace.orkit-marks?catalog=community)

Python はウミヘビ、Rust はカニ、Swift はトビウオです。Reef は 16×16 のグリッドで描いた 94 個の SVG アイコンを、105 種類のファイル名、325 種類の拡張子、80 種類のフォルダー名に割り当てます。ライトモードとダークモードで同じアイコンを使えます。

広く使われている言語には、それぞれ専用のアイコンがあります。Rust のカニや Swift のトビウオのような海の生き物もあれば、TypeScript や Go のように、ひれの付いた札に文字を入れたものもあります。フォルダーは開いてもアイコンが変わらず、開いているかどうかは横の矢印でわかります。

| 対象 | アイコン |
| --- | --- |
| `orca-plugin.json`, `orca-catalog.json` | [Orkit シンボル](icons/orkit.svg) |
| `tide.ts`, `tide.test.ts` | [TypeScript](icons/ts.svg) · [テスト](icons/test.svg) |
| `tide.rs`, `tide.py`, `tide.swift` | [Rust](icons/rust.svg) · [Python](icons/python.svg) · [Swift](icons/swift.svg) |
| `src`, `lib`, `components` | [ソースフォルダー](icons/source.svg) |
| `node_modules`, `dist`, `build` | [自動生成フォルダー](icons/quiet.svg) |
| その他のファイルとフォルダー | [ファイル](icons/file.svg) · [フォルダー](icons/folder.svg) |

Orca の画面からインストールすると、すぐに適用されます。コマンドラインやエージェントでインストールした場合は、**設定 → 外観 → アイコンテーマ** で **Orkit Reef** を選びます。Reef は Tide なしでも使えます。

以前の名前が Marks だったため、プラグイン ID は `orkit-marks`、テーマ ID は `marks` のままです。

[すべての割り当て](icons/theme.json)

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.ja.md) · [インストール](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [マニフェスト](orca-plugin.json)
