# Contributing to Orkit

For installation, see [INSTALL.md](INSTALL.md). For development, use a full Git checkout, Node.js and the Orca CLI. The [catalog checker](scripts/catalog.mjs) reads earlier Git commits to verify pinned releases.

## Work on a plugin

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
```

Pod runs in a sandboxed panel with workspace and agent read permissions. Review its permissions before approving development reloads. Load only the folder you plan to edit. Orca watches that folder and reloads the plugin after changes.

```sh
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
orca plugin dev load ./plugins/pod --json
```

To stop watching a folder you loaded, run the corresponding command.

```sh
orca plugin dev unload ./plugins/tide --json
orca plugin dev unload ./plugins/marks --json
orca plugin dev unload ./plugins/pod --json
```

Tide pairs app and terminal themes by name and mode. Reef maps filenames, extensions and folders to 16-unit SVGs. The [appearance tests](tests/appearance.test.mjs) check palette contrast, theme pairing and icon mappings.

## Preview and test

After changing the palettes or icons, run `node scripts/preview.mjs` and open [preview.html](preview.html) locally. Compare Deep and Salt in the code, diff and icon views. Check the covers against the [brand artwork](assets/brand/README.md). The preview script updates [preview data](assets/preview-data.js) only.

Run these commands from the repository root. For a new plugin, also run `orca plugin check` on its folder.

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
orca plugin check ./plugins/pod --json
node scripts/preview.mjs --check
```

## Update the catalog

1. Give a new plugin its own `plugins/<name>/orca-plugin.json`. Add an entry in [orca-catalog.json](orca-catalog.json) with `id`, `source`, `categories`, a short `description` and an empty `releases` array. Set `source.path` to the plugin directory. Put listing images in its `images/` folder so the [catalog script](scripts/catalog.mjs) can validate them.
2. For an existing plugin, bump its version when any file in its folder changes, including its README. Root documentation edits leave package hashes unchanged.
3. Commit the plugin files first, keeping the catalog changes for a separate commit. Orca's `release-entry` reads committed files from `HEAD`.
4. Run the following commands. The writer adds the release commit, content hash and theme colors. It preserves previous pins and keeps listing images on the latest release.

```sh
node scripts/catalog.mjs --write
node scripts/catalog.mjs --check
orca plugin validate ./orca-catalog.json --json
```

Review the diff and commit the catalog separately. The [Orca catalog guide](https://github.com/stablyai/orca/blob/main/docs/reference/plugin-authoring.md#5-publish-to-a-catalog) describes how subdirectories and pinned releases work.

## Update the documentation

Keep the [English README](README.md) and its [Korean](README.ko.md), [Simplified Chinese](README.zh-CN.md), [Japanese](README.ja.md), [Spanish](README.es.md) and [Brazilian Portuguese](README.pt-BR.md) versions aligned. Each one has a language switcher, three cover images and two copyable prompts. Check the links from each language and keep CLI details in [INSTALL.md](INSTALL.md).

Each plugin has the same six README filenames. Link both the name and the cover to the matching language. Keep language switches within the current plugin and link back to the matching Orkit README. Use full GitHub URLs for files outside the package so the links also work in downloaded ZIPs.

### Pod panel checks

[Watch the pod swim](assets/pod-voyage.mp4) · [Rest and wake](assets/pod-rest.mp4) · [Tall panel with sample agents](assets/pod-preview.png) · [Sixteen Codex companions](assets/pod-school.png)

Run `node scripts/check-pod.cjs` from the repository root with Playwright, Chromium and esbuild available. Set `CHROME_BIN` to use an existing Chromium executable. The script renders the real HTML panel with sample activity and checks selection, motion, workspace changes and read-only host calls. Set `POD_SHOTS` to an existing directory to save sample screenshots. The Orca test suite covers activity snapshots and animation state transitions separately.
