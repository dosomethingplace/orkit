# Orkit Reef

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Every mess deserves good icons.</h3>

![The word Reef in a dark sea, with a crab and a sea serpent on its letters and a flying fish above](images/cover.png)

[Install Reef](https://orca.dev/plugins/dosomethingplace.orkit-marks?catalog=community)

A sea serpent for Python, a crab for Rust, a flying fish for Swift. Reef maps 94 SVG icons on a 16×16 grid to 105 filenames, 325 extensions and 80 folder names. The same icons work on light and dark backgrounds.

Each widely used language has its own icon. Some are sea creatures, like the crab for Rust and the flying fish for Swift. Others are letters on a tile with a fin, like TypeScript and Go. An open folder keeps its icon, and the arrow next to it shows that it is open.

| Example | Icons |
| --- | --- |
| `orca-plugin.json`, `orca-catalog.json` | [Orkit symbol](icons/orkit.svg) |
| `tide.ts`, `tide.test.ts` | [TypeScript](icons/ts.svg) · [Test](icons/test.svg) |
| `tide.rs`, `tide.py`, `tide.swift` | [Rust](icons/rust.svg) · [Python](icons/python.svg) · [Swift](icons/swift.svg) |
| `src`, `lib`, `components` | [Source folder](icons/source.svg) |
| `node_modules`, `dist`, `build` | [Generated folder](icons/quiet.svg) |
| Other files and folders | [File](icons/file.svg) · [Folder](icons/folder.svg) |

Installing Reef in Orca turns it on. If you installed it from the command line or with an agent, choose **Orkit Reef** under **Settings → Appearance → Icon theme**. Reef works without Tide.

Reef used to be called Marks, so its plugin ID is still `orkit-marks` and its theme ID `marks`.

[All mappings](icons/theme.json)

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.md) · [Installation](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [Manifest](orca-plugin.json)
