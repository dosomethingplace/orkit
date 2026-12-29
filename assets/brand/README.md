# Orkit brand guide

[한국어](README.ko.md)

![Orkit — A toolkit for Orca.](horizon.svg)

An orca with a suitcase handle is the Orkit symbol. The sun, the waves and one motif for each plugin tie the covers together. For what you may do with these files, see the [license](../../BRAND.md).

## Logo

- Use the [black lockup](lockup.svg) on light and brand-colored backgrounds, and the [inverse lockup](lockup-inverse.svg) on dark ones. The [symbol](symbol.svg) on its own needs a light background.
- Leave clear space around the logo equal to the dot on the i, about a fifth of the logo's height.
- Keep the lockup at least 20 px tall. Below that, use the symbol.
- The logo is pure black and white. Do not recolor, outline, tilt or redraw it.

## Colors

| Name | Value | Shade | Use |
| --- | --- | --- | --- |
| Ink | `#080D11` | | Black in artwork, names on covers |
| Pearl | `#FBF8EF` | | White in artwork, header background |
| Deep | `#0C1116` | | Dark page, under code and documents |
| Salt | `#FFFDF8` | | Light page, under code and documents |
| Deep water | `#041E33` | | Sidebars, tab strip and terminal around the dark page |
| Salt water | `#DAF9F2` | | Sidebars, tab strip and terminal around the light page |
| Signal | `#FF6939` | `#D3461F` | Tide |
| Seafoam | `#75DED0` | `#169F98` | Reef |
| Sky | `#82B8FF` | `#3472BD` | Pod |

Shades are for the hills and orcas in the background. Themes and icons may shift a color for contrast: keywords are `#FF8559` in Deep and `#A62C00` in Salt.

### Shared roles

Tide, Reef and Pod use the same color for the same meaning. The Tide themes set these values, and `npm test` fails when a value here differs from them.

| Role | Deep | Salt | Where |
| --- | --- | --- | --- |
| You are here | `#5A2917` | `#FFD3BD` | Fill of the open tab and the current workspace in Tide |
| Needs attention | `#FF8157` | `#B33910` | Heading in Pod, the orange of Tide |
| Failed | `#FF8990` | `#AC263B` | Failed agents, error messages and the “!” badge in Pod, deleted files and removed lines in Tide |
| Working | `#8FC4FF` | `#155FA6` | Heading in Pod, the blue of Tide |
| Completed | `#74D7D4` | `#006C72` | Heading in Pod, links and the teal of Tide |
| Focus | `#FF8157` | `#B33910` | Outline around the item the keyboard is on, in Tide and Pod |
| Selection | `#09364C` | `#C4F2E8` | Row you select or point at, in Tide and Pod |

- Shape tells the meanings of orange apart. A pale fill is where you are, an outline is where the keyboard is, and text is something that needs attention. The current workspace has an outline as well as its fill. Colors in code are outside this rule.
- As a status color, green is only for additions in Tide and tests in Reef. Completed is teal.
- Drawings on the water in Pod are an exception. The “?” badge, the ripples and the bubbles keep their own colors.

## Type

Plugin names and the Deep and Salt labels are [Figtree](https://fonts.google.com/specimen/Figtree) ExtraBold, set tight to match the wordmark. The tagline is Figtree SemiBold. Convert both to paths, so the lettering looks the same everywhere and no font has to ship. Code samples stay as Menlo text.

## Covers and icons

- Plugin names are **Orkit** plus one short word. Add a variant with a middle dot, as in **Orkit Tide · Deep**.
- Every cover is one scene made of the plugin’s name, standing in a dark sea. The moon is the dot of the i in Tide, creatures from Reef’s icons sit on its letters, and the stem of the d in Pod is an orca’s fin. No other text, no screenshots.
- Every listing picture says one thing in its title. The title keeps its place at the top left, above a card 1440 px wide that runs off the bottom. Do not cut a row or a line of text at the edge.
- Look at every cover 64 px wide, the size in most lists in Orca, and 295 px wide, the size on orca.dev. A picture’s title has to read at 240 px. Draw few things, and large.
- Catalog icons show the suitcase orca on the plugin's color.

### Reef icons

Reef's icons use a 16-unit grid and flat shapes. Judge them at 12 px, the size in Orca's file tree, on both water colors.

- Draw a picture when the name or the job of a file brings a sea creature or one clear object to mind, like the crab for Rust, the scallop for shell scripts, the sea snail for PowerShell and the crown for Nim.
- Otherwise use a label, a tile with a dorsal fin and one to three letters, like TS, GO and ELM. Take the color from the language when you can, and keep labels with similar letters apart by color.
- Do not follow an official logo. Put the two side by side, large and at 12 px. If the logo comes to mind first, draw something else.
- Give each widely used language its own icon. What a file is for comes first, so tests, settings and lockfiles look the same in every language.
- Folders share one shape with a fin and differ by color. Only the agent and tools folders carry a mark, a sparkle and a gear, in place of the fin. Do not add open folders, because the arrow in the tree shows that. Files that Reef does not know get a page with a fin.
- Give the main color of a new icon a contrast of at least 3:1 on both water colors.

## Sources and export

| | Source | Export |
| --- | --- | --- |
| Tide cover | [tide-cover.svg](artwork/tide-cover.svg) | [cover.png](../../plugins/tide/images/cover.png), 1600×1000 |
| Reef cover | [marks-cover.svg](artwork/marks-cover.svg) | [cover.png](../../plugins/marks/images/cover.png), 1600×1000 |
| Pod cover | [pod-cover.svg](artwork/pod-cover.svg) | [cover.png](../../plugins/pod/images/cover.png), 1600×1000 |
| Catalog icons | [Tide](artwork/tide-icon.svg) · [Reef](artwork/marks-icon.svg) · [Pod](artwork/pod-icon.svg) | `images/icon.png` in each plugin, 512×512 |
| Tide backgrounds | [render-tide.cjs](../../scripts/render-tide.cjs), with the colors of the themes | Deep [picture](../../plugins/tide/images/deep-water.png) and [video](../../plugins/tide/images/deep-water.mp4) · Salt [picture](../../plugins/tide/images/salt-water.png) and [video](../../plugins/tide/images/salt-water.mp4), 1920×1200 and 1440×900 |
| Link preview | [social.svg](artwork/social.svg) | [social.png](social.png), 1280×640 |

[shoot-listing.cjs](../../scripts/shoot-listing.cjs) exports the three covers. For the icons and the link preview, set `CHROME_BIN` to a Chromium executable on macOS, which has Menlo, and run this from the repository root, changing the size and paths as needed.

```sh
"$CHROME_BIN" --headless --hide-scrollbars --window-size=1280,640 \
  --screenshot="$PWD/assets/brand/social.png" \
  "file://$PWD/assets/brand/artwork/social.svg"
```

Look at every export before you ship it, then raise the plugin's version. The link preview is uploaded by hand in the GitHub repository settings.
