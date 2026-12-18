# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">全都自动化了。然后盯着看了一整天。</h3>

![按状态分组的智能体](images/cover.png)

每个智能体都有一只鲸鱼伙伴，它们的花纹和游姿各有不同。选中它即可查看名字、性格和配饰。只要会话 ID 相同，在另一个终端恢复会话时也能见到同一个伙伴。没有会话 ID 时，Pod 使用终端 ID，两者都没有时则按列表顺序分配。

每只海豚代表一个智能体。选择海豚或任务即可查看详情。水面上的 **?** 表示等待回复，**!** 表示任务受阻或 Orca 报告了失败。任务完成时，海豚会跃出水面一次。暂停动画不会停止智能体的工作。

在 Orca 侧边栏打开 **Orkit Pod**，顶部会显示当前工作区。等待响应或受阻的智能体排在最前面，随后是正在工作和已完成任务的智能体。时间表示当前状态的持续时长或任务完成的时间。如果 Orca 未提供标题，Pod 会显示智能体类型及其在列表中的序号。

需要 Orca 1.4.313 或更高版本。Pod 在沙盒面板中仅读取工作区和智能体状态，不读取会话历史记录、不启动智能体，也不恢复会话。

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.zh-CN.md) · [安装](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [权限](orca-plugin.json)
