# Contributing to Orkit

For installation, see [INSTALL.md](INSTALL.md). For development, use a full Git checkout, Node.js 22.18 or later and the Orca CLI. The [catalog checker](scripts/catalog.mjs) reads earlier Git commits to verify pinned releases.

## Work on a plugin

```sh
git clone https://github.com/dosomethingplace/orkit.git
cd orkit
npm ci
npx playwright install chromium
```

`npm ci` installs only the tools for the checks. The plugins have no dependencies and no build step.

Load only the folder you plan to edit. Orca watches that folder and reloads the plugin after changes. Pod runs in a sandboxed panel with workspace and agent read permissions. Review them before you approve it.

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

To keep the released plugins installed next to yours, run `npm run dev:plugins`. It copies all three to `~/Library/Application Support/orkit-dev`, names them Orkit Tide Dev, Orkit Reef Dev and Orkit Pod Dev, and asks Orca to read them again. The first time, run the load commands it prints, approve Pod, and unload the folders above.

To try another workspace, run the same command there. The folders stay the same, so your theme choices and Pod’s approval stay too, unless Pod asks for new access. Never release from the copies.

Tide pairs app and terminal themes by name and mode. Reef maps filenames, extensions and folders to 16-unit SVGs. Pod draws its ocean on a canvas, and its labels in six languages are in [strings.ts](plugins/pod/src/strings.ts).

## Preview and test

After changing the palettes or icons, run `node scripts/preview.mjs` and open [preview.html](preview.html) locally. Compare Deep and Salt in the code, diff and icon views. Check the covers against the [brand artwork](assets/brand/README.md). The preview script updates [preview data](assets/preview-data.js) only.

Run the checks from the repository root. GitHub runs the same command on pull requests and on pushes to `main`.

```sh
npm run check
```

It has four parts, which you can also run on their own.

- `npm test` checks palette contrast, also on the water behind Tide and where a selection and diff colors overlap, whether Orca accepts that picture and video, theme pairing, plugin and theme IDs, icon mappings, README links and numbers, the shared colors in the brand guide, and that development names stay out of releases, and runs Pod’s unit tests.
- `npm run test:icons` opens every Reef icon in Chromium and finds files that are broken or empty.
- `npm run test:panel` opens the real Pod panel in Chromium with a stand-in for Orca and uses it like a person would, once in the system font and once in a wide one.
- `node scripts/preview.mjs --check` tells you when the preview data is out of date.

Set `CHROME_BIN` to check the icons and the panel with a Chromium you already have.

The commands below need the Orca CLI, so GitHub does not run them. Run them yourself before you open a pull request. For a new plugin, also run `orca plugin check` on its folder.

```sh
npm run types
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
orca plugin check ./plugins/pod --json
```

### Covers and listing pictures

Every cover is one scene made of the plugin’s name. Every picture says one thing in its title, at the same place, above a card that runs off the bottom. [shoot-listing.cjs](scripts/shoot-listing.cjs) draws the covers and the pictures that need no app. The commands below use its card for what they capture. It loads the font of the titles from Google Fonts.

```sh
node scripts/shoot-listing.cjs
```

### Pod’s pictures

[Pod in motion](assets/pod.webp), which the READMEs of earlier releases show · [Tall panel with sample agents](assets/pod-preview.png) · [Sixteen companions](assets/pod-school.png)

After changing how Pod looks or moves, render its clip, screenshots and samples again.

```sh
node scripts/shoot-pod.cjs
```

This replaces the pictures in the repository. Add a folder to the command to write them there instead. Run it on macOS, because the text in them uses the system font, and look at every picture before you commit it.

### Tide’s water

[Deep](plugins/tide/images/deep-water.png) · [Salt](plugins/tide/images/salt-water.png)

The still pictures and the looping videos behind Tide, a night of one minute, are drawn by one script, with colors from the [themes](plugins/tide/themes/dark.json). After changing the palettes or the drawing, make them again. It needs [ffmpeg](https://ffmpeg.org) and takes about a minute.

```sh
node scripts/render-tide.cjs
```

It reads every frame of the finished videos and stops when a terminal color falls below 4.5:1 on one, when the loop shows, or when the video does not start with the still picture. Only when all of them pass does it replace the files and [the record](tests/fixtures/tide-water.json) of their colors, hashes and measurements. `npm run check` never makes the videos. It checks their format, the colors on the still pictures, where the moon shows in windows of different shapes, and that the record matches the themes and the files. Commit the record with the pictures. Watch both videos in Orca before you commit them.

### Tide’s and Reef’s screenshots

[Tide in Deep](plugins/tide/images/moonlight.png) · [Tide in Salt](plugins/tide/images/day.png) · [Reef in both](plugins/marks/images/shapes.png)

After changing the palettes, the water or the icons, take the screenshots again.

```sh
node scripts/shoot-orca.cjs
```

It needs macOS and Orca in `/Applications`. For about half a minute it runs a second Orca without a window, on a made-up project with a temporary profile, and leaves the one you work in alone. Look at every picture before you commit it.

## Update the catalog

1. Give a new plugin its own `plugins/<name>/orca-plugin.json`. Add an entry in [orca-catalog.json](orca-catalog.json) with `id`, `source`, `categories`, a short `description` and an empty `releases` array. Set `source.path` to the plugin directory. Put listing images in its `images/` folder so the [catalog script](scripts/catalog.mjs) can validate them.
2. For an existing plugin, bump its version when any file in its folder changes, including its README. Root documentation edits leave package hashes unchanged. Change its `description` only in the manifest, because the writer below copies it to the catalog.
3. Commit everything except `orca-catalog.json` first. The catalog gets its own commit after it, because Orca's `release-entry` reads committed files from `HEAD`.
4. Run the following commands. The writer adds the release commit, content hash and theme colors, and `--check` fails when a description differs from its manifest. It preserves previous pins and keeps listing images on the latest release.

```sh
node scripts/catalog.mjs --write
node scripts/catalog.mjs --check
orca plugin validate ./orca-catalog.json --json
```

Review the diff and commit the catalog on its own. The catalog pins the first commit by its SHA, so never squash or rebase the two. Fast-forward `main` to them or use a merge commit. The [Orca catalog guide](https://github.com/stablyai/orca/blob/main/docs/reference/plugin-authoring.md#5-publish-to-a-catalog) describes how subdirectories and pinned releases work.

## Publish

The [community directory](https://orca.dev/plugins/dosomethingplace/orkit) lists whatever the newest `vX.Y.Z` tag contains. One tag covers all three plugins, so its number must be higher than every earlier tag, even when the plugin that changed has a lower version. After `v1.3.1`, an update to Tide alone ships as `v1.3.2` or later. Never move a pushed tag. The directory keeps the first commit it saw for each version.

Both commits must be on `main` before you tag, because the Orkit catalog is read from there. Tag only a commit whose check on Linux is green, because its fonts and browser differ from those on your computer. Open a draft pull request with both commits and wait for the check. Then make sure that `git status` is clean, bring them over without the merge button, which would change the commits, tag the catalog commit and push both together.

```sh
git switch main
git merge --ff-only <branch>
git tag -a v1.3.1 -m "Orkit v1.3.1"
git push --atomic origin main v1.3.1
```

Build one ZIP per plugin, named after that plugin’s own version. Reef’s folder is still called `marks`. These commands write the ZIPs next to the repository, so they cannot end up in a commit.

```sh
git archive --format=zip -o ../orkit-tide-v1.2.1.zip v1.3.1:plugins/tide
git archive --format=zip -o ../orkit-reef-v1.0.4.zip v1.3.1:plugins/marks
git archive --format=zip -o ../orkit-pod-v1.1.4.zip v1.3.1:plugins/pod
```

Check the listing page, usually within an hour, before you push another tag. A tag replaced too soon is never listed, as happened with `v0.2.1`. Then write a GitHub release that names the version of each changed plugin, and attach the three ZIPs. Installed copies update by themselves once the listing is 12 hours old.

## Update the documentation

Keep the [English README](README.md) and its [Korean](README.ko.md), [Simplified Chinese](README.zh-CN.md), [Japanese](README.ja.md), [Spanish](README.es.md) and [Brazilian Portuguese](README.pt-BR.md) versions aligned. Each one has a language switcher, three covers with install links and two copyable prompts. Check the links from each language and keep CLI details in [INSTALL.md](INSTALL.md).

Each plugin has the same six README filenames. Link both the name and the cover to the matching language. Keep language switches within the current plugin and link back to the matching Orkit README. Use full GitHub URLs for files outside the package so the links also work in downloaded ZIPs.

Quote Orca’s settings and Pod’s labels as the app shows them in that language.
