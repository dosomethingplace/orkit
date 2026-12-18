![Orkit — A toolkit for Orca.](assets/brand/horizon.svg)

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

Orkit 是一个 Orca [插件目录](orca-catalog.json)。Tide 让编辑器和终端的配色保持一致，Marks 用图标区分文件和文件夹。两个插件可以单独安装，也可以搭配使用。

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Deep 和 Salt 的语法高亮与终端配色](plugins/tide/images/cover.png) | ![深色和浅色背景下的文件与文件夹图标](plugins/marks/images/cover.png) |
| 深色主题 Deep 和浅色主题 Salt，均配有相应的语法高亮和终端配色。 | 41 个用于文件和文件夹的 SVG 图标。 |

在本地用浏览器打开仓库中的 [preview.html](preview.html)，即可对比代码、差异视图、终端配色和图标。预览无需联网，也不会更改 Orca 设置。

## 从插件目录安装

在 Orca 1.4.246 或更高版本中，运行以下命令添加 Orkit 插件目录。

```sh
orca plugin catalog add qpwoei0123/orkit --ref main
```

首次运行时会返回 `approval_required`。请确认安装和自动更新使用的仓库地址是 `https://github.com/qpwoei0123/orkit.git`，分支是 `main`，然后执行 Orca 输出的带有 `--approve` 的命令。

按需执行以下一条或两条命令。

```sh
orca plugin install qpwoei0123.orkit-tide
orca plugin install qpwoei0123.orkit-marks
```

## 选择主题

- 在 **Settings → Appearance** 中，为深色模式选择 **Orkit Tide · Deep**，为浅色模式选择 **Orkit Tide · Salt**。在 **Terminal themes** 中选择同名配色。[Tide 设置说明（韩文）](plugins/tide/README.md)
- 在 **Settings → Appearance → Icon theme** 中选择 **Orkit Marks**。[Marks 设置说明（韩文）](plugins/marks/README.md)

## 本地开发

克隆仓库后，只需加载要修改的插件目录。

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

目录中的文件发生变化时，Orca 会自动重新加载插件。要停止监听，请运行 `orca plugin dev unload ./plugins/tide --json` 或 `orca plugin dev unload ./plugins/marks --json`。

## 维护插件目录

1. 添加新插件时，先创建 `plugins/<名称>/orca-plugin.json`，再向[插件目录](orca-catalog.json)添加包含 `id`、`source`、`categories` 和空数组 `releases` 的条目。将 `source.path` 设为插件所在目录的路径。修改现有插件的文件时，需要更新插件版本号。
2. 更改 Tide 的颜色或 Marks 的图标后，运行 `node scripts/preview.mjs` 更新预览数据，并检查封面图。
3. 运行下方的测试和插件检查命令，然后先提交插件文件。
4. 运行 `node scripts/catalog.mjs --write` 更新[插件目录](orca-catalog.json)。[脚本](scripts/catalog.mjs)通过 Orca 的 `release-entry` 获取新版本的提交记录和内容哈希，并添加主题色样。旧版本的提交记录和哈希保持不变，只有最新版本保留封面和图标。检查插件目录后，单独提交这次更新。

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
node scripts/catalog.mjs --check
```

两个插件都只包含数据，无需执行权限。[测试](tests/)涵盖颜色对比度和图标映射。

[品牌素材和标志](assets/brand/) · [颜色和图标测试](tests/appearance.test.mjs)
