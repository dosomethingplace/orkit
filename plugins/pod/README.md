# Orkit Pod

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Automate everything. Watch it all day.</h3>

See which agent needs you. Every agent is an orca that surfaces when it waits for you and naps when it is done.

**Pod only watches. It changes nothing.** It reads the names and status of your workspace and agents, including chat titles. It never reads files or conversations, sends anything out, or starts or controls agents.

<picture><source media="(prefers-reduced-motion: reduce)" srcset="images/cover.png"><img src="https://raw.githubusercontent.com/dosomethingplace/orkit/main/assets/pod.webp" width="1600" alt="Orkit Pod in Deep and Salt. One orca waits at the surface inside orange rings, others swim, and two sleep in bubbles."></picture>

[Install Pod](https://orca.dev/plugins/dosomethingplace.orkit-pod?catalog=community)

Every agent in the current workspace gets an orca: Claude Code, Codex, Gemini and any other that Orca reports. The ocean shows who is working and who is waiting for you.

| In the ocean | What it means |
| --- | --- |
| Swimming with the pod | **Working**. New orcas swim in from the left. |
| **?** at the surface, orange rings | Your turn: **Waiting** or **Blocked**. |
| **!** at the surface | Orca reported a failure: **Failed**. |
| Two mint rings, fading out | Just finished. |
| Asleep in a bubble | **Completed**. It swims back out when work resumes. |

Pod notices failures only while its panel is open.

Point at an orca to see its name, personality and current task. Click it to find that task in the list. A chat without a title goes by the name of its orca. Pause stops the animation, not the list. Pod starts paused if your system reduces motion, and remembers what you choose.

The same session always brings back the same orca, even in another terminal. The list follows Orca’s theme and speaks the six languages above.

The fins next to its tier show how rare an orca is: none for Common, one for Uncommon, two for Rare, three for Epic and four for Legendary. An Epic or Legendary orca makes a short entrance, once.

The book in the header opens the **Logbook**, with 17 kinds of orcas to meet. Each keeps the first one you met. Pod remembers them on this computer only, and removing Pod erases them.

Open **Orkit Pod** in the right sidebar. Pod requires Orca 1.4.313 or later. It runs in a sandboxed panel, where Orca blocks network access, with permission to read the workspace and agent status. Chat titles come from Orca and can contain words from your chat.

[Orkit](https://github.com/dosomethingplace/orkit/blob/main/README.md) · [Installation](https://github.com/dosomethingplace/orkit/blob/main/INSTALL.md) · [Permissions](orca-plugin.json)
