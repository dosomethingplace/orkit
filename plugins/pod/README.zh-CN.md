# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">全都自动化了。然后盯着看了一整天。</h3>

一眼看出哪个智能体在等你。每个智能体都是一头虎鲸，等你回应时浮上水面，完成后就去睡觉。

**Pod 只看，不做任何更改。** 它读取工作区和智能体的名称、状态以及聊天标题。它不读取文件或对话内容，不向外发送任何内容，也不启动或操控智能体。

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/cover.png"><img src="https://raw.githubusercontent.com/dosomethingplace/orkit/main/assets/pod.webp" width="1600" alt="Deep 和 Salt 主题下的 Orkit Pod。一头虎鲸浮在水面，被橙色波纹环绕，等待回复；其他虎鲸在游动，两头在气泡里睡觉。"></picture>

[安装 Pod](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community)

当前工作区里的每个智能体都是一头虎鲸。看看这片海，就知道谁在工作、谁在等你。凡是 Orca 会报告状态的智能体都会出现在这里，包括 Claude Code、Codex 和 Gemini。

| 海里 | 含义 |
| --- | --- |
| 跟着鲸群游动 | **进行中**。新来的虎鲸从左侧游入。 |
| 浮在水面，**?** 和橙色波纹 | 轮到你了：**等待回复**或**等待确认**。 |
| 浮在水面，**!** | Orca 报告了**失败**。 |
| 两圈薄荷绿波纹，随后隐去 | 刚刚完成。 |
| 在气泡里睡觉 | **已完成**。恢复工作时会再游出来。 |

Pod 只有在面板打开时才能发现失败。

将鼠标悬停在虎鲸上，即可查看名字、性格和当前任务。点击虎鲸，可以在列表中找到对应的任务。没有标题的聊天会显示虎鲸的名字。暂停只会停下动画，列表仍会更新。如果系统开启了“减弱动态效果”，Pod 打开时即为暂停状态，并会记住你之后的选择。

同一个会话即使换了终端，回来的也是同一头虎鲸。列表跟随 Orca 的主题，并支持上方的六种语言。

等级旁的背鳍越多，虎鲸越少见：普通没有，优秀一片，稀有两片，史诗三片，传说四片。史诗和传说虎鲸会有一次简短的登场，仅此一次。

点击顶部的手册按钮，即可打开**图鉴**。这里有 17 种虎鲸等你遇见，每一种都会留下你最先遇到的那头。这些记录只保存在这台电脑上，移除 Pod 后就会清除。

在右侧边栏打开 **Orkit Pod**。需要 Orca 1.4.313 或更高版本。Pod 在沙盒面板中运行，Orca 会阻止该面板访问网络；它只有读取工作区和智能体状态的权限。聊天标题由 Orca 提供，其中可能包含你在对话中写的内容。

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.zh-CN.md) · [安装](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [权限](orca-plugin.json)
