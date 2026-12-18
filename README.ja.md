![Orkit — A toolkit for Orca.](assets/brand/horizon.svg)

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

Orkit は Orca 用の[プラグインカタログ](orca-catalog.json)です。Tide でエディターとターミナルの配色を揃え、Marks でファイルやフォルダーを見分けやすくできます。どちらか一方だけでも使えます。

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Deep と Salt のシンタックスハイライトとターミナルの配色](plugins/tide/images/cover.png) | ![暗い背景と明るい背景に表示したファイルとフォルダーのアイコン](plugins/marks/images/cover.png) |
| ダークテーマの Deep とライトテーマの Salt。それぞれに合わせたシンタックスハイライトとターミナルの配色が付属します。 | ファイルとフォルダー用の SVG アイコン 41 種類。 |

手元のリポジトリにある [preview.html](preview.html) をブラウザーで開くと、コード、差分、ターミナルの配色、アイコンを比較できます。プレビューはオフラインで動作し、Orca の設定は変わりません。

## カタログからインストールする

Orca 1.4.246 以降で次のコマンドを実行し、Orkit のカタログを追加します。

```sh
orca plugin catalog add qpwoei0123/orkit --ref main
```

初回は `approval_required` が表示されます。インストールと自動更新に使うリポジトリが `https://github.com/qpwoei0123/orkit.git`、ブランチが `main` であることを確認し、Orca が表示する `--approve` 付きのコマンドを実行します。

使いたいプラグインのコマンドを実行します。両方インストールすることもできます。

```sh
orca plugin install qpwoei0123.orkit-tide
orca plugin install qpwoei0123.orkit-marks
```

## テーマを選ぶ

- **Settings → Appearance** でダークモードには **Orkit Tide · Deep**、ライトモードには **Orkit Tide · Salt** を選びます。**Terminal themes** では同じ名前の配色を選びます。[Tide の設定ガイド（韓国語）](plugins/tide/README.md)
- **Settings → Appearance → Icon theme** で **Orkit Marks** を選びます。[Marks の設定ガイド（韓国語）](plugins/marks/README.md)

## ローカルで開発する

リポジトリをクローンし、編集するプラグインのフォルダーだけを読み込みます。

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

フォルダー内のファイルを変更すると、Orca がプラグインを自動で読み込み直します。監視を終了するには、`orca plugin dev unload ./plugins/tide --json` または `orca plugin dev unload ./plugins/marks --json` を実行します。

## カタログを管理する

1. 新しいプラグインには `plugins/<名前>/orca-plugin.json` を作成します。[カタログ](orca-catalog.json)に `id`、`source`、`categories`、空の `releases` 配列を含む項目を追加し、`source.path` にプラグインのフォルダーを指定します。既存のプラグインのファイルを変更したら、バージョンを上げます。
2. Tide の色や Marks のアイコンを変更したら、`node scripts/preview.mjs` でプレビューデータを更新し、カバー画像を確認します。
3. 以下のテストとプラグインの検証を実行し、先にプラグインのファイルをコミットします。
4. `node scripts/catalog.mjs --write` で[カタログ](orca-catalog.json)を更新します。[スクリプト](scripts/catalog.mjs)は Orca の `release-entry` から新しいバージョンのコミットとコンテンツハッシュを取得し、テーマの色見本を追加します。過去のコミットとハッシュは保持し、カバー画像とアイコンは最新版にのみ残します。カタログを検証したら、変更を別のコミットにまとめます。

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
node scripts/catalog.mjs --check
```

どちらのプラグインもデータのみで構成され、実行権限は不要です。[テスト](tests/)では色のコントラストとアイコンの割り当てを確認します。

[ブランド素材とロゴ](assets/brand/) · [配色とアイコンのテスト](tests/appearance.test.mjs)
