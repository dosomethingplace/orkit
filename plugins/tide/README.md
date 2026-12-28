# Orkit Tide

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">New theme. Same bugs.</h3>

![Orca in Deep, with a terminal in front of a copper moon and its light on dark water](images/workspace-deep.png)

[Install Tide](https://orca.dev/plugins/dosomethingplace.orkit-tide?catalog=community)

Every minute, a night passes behind your terminals and chats. The moon rises from the sea, crosses the sky and sinks back, and its light on the water leans after it. In Salt it is the sun. **To see it, set Orca’s Background opacity to 0.3.**

Your code sits on a page by the water. In Deep the page is near-black ink with coral keywords and mint strings, and the sidebars, tab strip and terminals around it are deep sea. In Salt the page is warm paper with vermilion and green, and the water around it is pale mint. Each syntax category keeps its color family across both themes.

![A moon in Deep and a sun in Salt over slow water, behind the text of a terminal](images/cover.png)

| Theme | App and editor | Terminal | Background |
| --- | --- | --- | --- |
| Orkit Tide · Deep | [Deep](themes/dark.json) | [ANSI](terminal/dark.json) | [Picture](images/deep-water.png) · [Video](images/deep-water.mp4) |
| Orkit Tide · Salt | [Salt](themes/light.json) | [ANSI](terminal/light.json) | [Picture](images/salt-water.png) · [Video](images/salt-water.mp4) |

## Apply Tide

Installing Tide in Orca turns on both themes and both terminal palettes. If you installed it from the command line or with an agent, choose them yourself.

1. In **Settings → Appearance**, set **Dark theme** to **Orkit Tide · Deep** and **Light theme** to **Orkit Tide · Salt**.
2. Under **Terminal themes**, choose the palettes with the same names.
3. In the terminal settings, lower **Background opacity** from 1 to **0.3**. At 1 the terminal covers the water completely.

The water moves in Orca 1.4.254 and later while its window is in front. Earlier versions show a still picture. Chats show the water much more faintly than terminals.

To stop only the movement, turn on reduced motion in your system settings. To remove the water, set **Background opacity** back to 1. **Reduce visual effects** in Orca, or reduced transparency in your system, removes the picture too.

Tide includes only themes, palettes and the pictures behind them. Even the moving background contains no code and needs no permissions.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.md) · [Installation](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [Manifest](orca-plugin.json)
