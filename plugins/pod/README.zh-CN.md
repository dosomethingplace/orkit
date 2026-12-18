# Orkit Pod

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <strong>简体中文</strong> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">全都自动化了。然后盯着看了一整天。</h3>

![Deep 和 Salt 主题下游动的虎鲸、等待回复的波纹和休息中的虎鲸气泡](images/cover.png)

每个智能体都有一只虎鲸伙伴。每次创建会话时，虎鲸的体色、花纹和游姿都会随机确定。选中它即可查看名字、性格和配饰。只要会话 ID 相同，在另一个终端恢复会话时也能见到同一个伙伴。没有会话 ID 时，Pod 使用终端 ID，两者都没有时则按列表顺序分配。

新伙伴从左侧加入，跟着鲸群向右游。等待回复时，它会浮到水面附近，头顶出现 **?**。任务受阻或 Orca 报告失败时，它会稍稍落后，头顶出现 **!**。等待回复时，橙色波纹会缓缓地一圈圈扩散。任务完成时，两圈薄荷绿色的波纹依次扩散，伙伴在原地渐渐隐去。已完成的任务仍保留在列表中。选择伙伴或任务即可查看详情。暂停只会让动画停下来。

任务完成后，只要伙伴还在 Orca 列表中，就会在左侧的气泡里休息。将鼠标悬停在它的脸上，它就会睁开眼睛，你也能看到它上次的任务。工作恢复时，波纹从气泡向外扩散，伙伴随之游出。

在 Orca 侧边栏打开 **Orkit Pod**，顶部会显示当前工作区。等待响应或受阻的智能体排在最前面，随后是正在工作和已完成任务的智能体。时间表示当前状态的持续时长或任务完成的时间。如果 Orca 未提供标题，Pod 会显示智能体类型及其在列表中的序号。

需要 Orca 1.4.313 或更高版本。Pod 在沙盒面板中仅读取工作区和智能体状态，不读取会话历史记录、不启动智能体，也不恢复会话。

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.zh-CN.md) · [安装](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [权限](orca-plugin.json)
