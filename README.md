![Orkit — A toolkit for Orca.](assets/brand/horizon.svg)

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

Orkit is a [plugin catalog](orca-catalog.json) for Orca. Use Tide to match your editor and terminal colors, Marks to tell files and folders apart, or both.

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Syntax colors and terminal palettes for Deep and Salt](plugins/tide/images/cover.png) | ![File and folder icons on dark and light backgrounds](plugins/marks/images/cover.png) |
| Deep for dark mode and Salt for light mode, with matching syntax highlighting and terminal palettes. | 41 SVG icons for files and folders. |

Open [preview.html](preview.html) in a browser from a local copy of the repository to compare code, diffs, terminal colors and icons. The preview works offline and leaves your Orca settings unchanged.

## Install from the catalog

With Orca 1.4.246 or later, add the Orkit catalog using the Orca CLI.

```sh
orca plugin catalog add qpwoei0123/orkit --ref main
```

The first run returns `approval_required`. Check that the source for installs and automatic updates is `https://github.com/qpwoei0123/orkit.git` on the `main` branch. Then run the command Orca prints with `--approve`.

Run either or both of these commands.

```sh
orca plugin install qpwoei0123.orkit-tide
orca plugin install qpwoei0123.orkit-marks
```

## Choose a theme

- In **Settings → Appearance**, select **Orkit Tide · Deep** for dark mode or **Orkit Tide · Salt** for light mode. In **Terminal themes**, choose the palette with the same name. [Tide guide in Korean](plugins/tide/README.md)
- In **Settings → Appearance → Icon theme**, select **Orkit Marks**. [Marks guide in Korean](plugins/marks/README.md)

## Develop locally

Clone the repository and load only the plugin folders you want to edit.

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

Orca reloads the plugin when files in its folder change. To stop watching a folder, run `orca plugin dev unload ./plugins/tide --json` or `orca plugin dev unload ./plugins/marks --json`.

## Maintain the catalog

1. For a new plugin, create `plugins/<name>/orca-plugin.json`. Add an entry to the [catalog](orca-catalog.json) with `id`, `source`, `categories` and an empty `releases` array. Point `source.path` to the plugin folder. When you change files in an existing plugin, bump its version.
2. When Tide colors or Marks icons change, run `node scripts/preview.mjs` to refresh the preview data and review the cover images.
3. Run the tests and plugin checks below, then commit the plugin files first.
4. Run `node scripts/catalog.mjs --write` to update the [catalog](orca-catalog.json). The [script](scripts/catalog.mjs) uses Orca’s `release-entry` to record the commit and content hash and adds theme swatches. It preserves earlier release pins and keeps the cover and icon only on the latest release. Check the catalog and commit it separately.

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
node scripts/catalog.mjs --check
```

Both plugins contain only data and request no execution permissions. The [tests](tests/) cover color contrast and icon mappings.

[Brand assets and logos](assets/brand/) · [Color and icon tests](tests/appearance.test.mjs)
