# Orkit brand guide

[한국어](README.ko.md)

![Orkit — A toolkit for Orca.](horizon.svg)

An orca with a suitcase handle is the Orkit symbol. The sun, the wave and the shapes rising out of the water tie the covers together. For what you may do with these files, see the [license](../../BRAND.md).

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
| Deep | `#10161C` | | Dark surface |
| Salt | `#FCFAF5` | | Light surface |
| Signal | `#FF6939` | `#D3461F` | Tide |
| Seafoam | `#75DED0` | `#169F98` | Reef |
| Sky | `#82B8FF` | `#3472BD` | Pod |

Shades are for the hills and orcas in the background. Themes and icons may shift a color for contrast: keywords are `#FF8157` in Deep and `#B33910` in Salt.

## Type

Plugin names and the Deep and Salt labels are [Figtree](https://fonts.google.com/specimen/Figtree) ExtraBold, set tight to match the wordmark. The tagline is Figtree SemiBold. Convert both to paths, so the lettering looks the same everywhere and no font has to ship. Code samples stay as Menlo text.

## Covers and icons

- Plugin names are **Orkit** plus one short word. Add a variant with a middle dot, as in **Orkit Tide · Deep**.
- Every cover has one motif in front of the sun: a fin for Tide, coral for Reef, a pod of three orcas for Pod. The logo, name and samples share a left edge at x = 82.
- The lower half shows Deep and Salt side by side, with the plugin's real colors, icons or panel.
- Catalog icons show the suitcase orca on the plugin's color.
- Reef's file icons use a 16-unit grid and flat shapes. Judge them at 12 px, the size in Orca's file tree.

## Sources and export

| | Source | Export |
| --- | --- | --- |
| Tide cover | [tide-cover.svg](artwork/tide-cover.svg) | [cover.png](../../plugins/tide/images/cover.png), 1600×1000 |
| Reef cover | [marks-cover.svg](artwork/marks-cover.svg) | [cover.png](../../plugins/marks/images/cover.png), 1600×1000 |
| Pod cover | [pod-cover.svg](artwork/pod-cover.svg) and the live panel | [cover.png](../../plugins/pod/images/cover.png), 1600×1000 |
| Catalog icons | [Tide](artwork/tide-icon.svg) · [Reef](artwork/marks-icon.svg) · [Pod](artwork/pod-icon.svg) | `images/icon.png` in each plugin, 512×512 |
| Tide backgrounds | [Deep](artwork/dark-swell.svg) · [Salt](artwork/light-swell.svg) | [Deep](../../plugins/tide/images/dark-swell.png) · [Salt](../../plugins/tide/images/light-swell.png), 2560×1440 |
| Link preview | [social.svg](artwork/social.svg) | [social.png](social.png), 1280×640 |

Export on macOS, which has Menlo. Set `CHROME_BIN` to a Chromium executable and run this from the repository root, changing the size and paths as needed.

```sh
"$CHROME_BIN" --headless --hide-scrollbars --window-size=1600,1000 \
  --screenshot="$PWD/plugins/tide/images/cover.png" \
  "file://$PWD/assets/brand/artwork/tide-cover.svg"
```

Pod's cover is captured by [shoot-pod.cjs](../../scripts/shoot-pod.cjs), which lays `pod-cover.svg` over the running panel. Look at every export before you ship it, then raise the plugin's version. The link preview is uploaded by hand in the GitHub repository settings.
