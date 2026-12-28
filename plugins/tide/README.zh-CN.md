# Orkit Tide

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">主题换了，Bug 还是那些。</h3>

![Deep 主题下的 Orca，终端后面是一轮铜色的月亮和映在深色水面上的月光](images/workspace-deep.png)

[安装 Tide](https://orca.dev/plugins/dosomethingplace.orkit-tide?catalog=community)

每分钟，终端和聊天窗口后面都会过去一夜。月亮从海上升起，划过天空，再沉入海中，水面上的月光也随之倾斜。Salt 中则是太阳。**想看到它，请将 Orca 的背景不透明度调到 0.3。**

代码写在水边的纸上。Deep 是墨色的纸，用珊瑚色标出关键字，用薄荷绿标出字符串，侧边栏、标签栏和终端则是深海的颜色。Salt 是暖白色的纸，使用朱红色和绿色，周围的水是浅薄荷色。切换主题时，同类语法元素仍使用相同的色系。

![Deep 的月亮和 Salt 的太阳，低悬在终端文字后面的水面上](images/cover.png)

| 主题 | 应用与编辑器 | 终端 | 背景图 |
| --- | --- | --- | --- |
| Orkit Tide · Deep | [Deep](themes/dark.json) | [ANSI](terminal/dark.json) | [图片](images/deep-water.png) · [视频](images/deep-water.mp4) |
| Orkit Tide · Salt | [Salt](themes/light.json) | [ANSI](terminal/light.json) | [图片](images/salt-water.png) · [视频](images/salt-water.mp4) |

## 应用 Tide

在 Orca 中安装后，两款主题和终端配色会立即启用。如果是通过命令行或智能体安装的，请手动选择。

1. 在 **设置 → 外观** 中，将 **深色主题** 设为 **Orkit Tide · Deep**，将 **浅色主题** 设为 **Orkit Tide · Salt**。
2. 在 **终端主题** 中选择同名配色方案。
3. 在终端设置中，将 **背景不透明度** 从 1 调到 **0.3**。为 1 时，终端会完全遮住水面。

在 Orca 1.4.254 及更高版本中，窗口位于最前面时水面会流动。更早的版本会显示静态图片。聊天窗口中的水面比终端里淡得多。

如果只想让画面静止，请在系统设置中开启减弱动态效果。如果不想显示水面，请将 **背景不透明度** 调回 1。开启 Orca 的 **减少视觉效果** 或系统的降低透明度后，图片也会消失。

Tide 只包含主题、配色方案和背景图像。动态背景同样不含代码，也不需要任何权限。

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.zh-CN.md) · [安装](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [插件清单](orca-plugin.json)
