# Orkit Pod

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Automate everything. Watch it all day.</h3>

![Agent activity by status](images/cover.png)

Each agent has a pixel companion. Select one to see its name, personality and accessories. The same session ID brings back the same companion, even in another terminal. Without a session ID, Pod uses the terminal ID or, as a last resort, the position in the list.

Each dolphin represents an agent. Select a dolphin or a task to see its details. A **?** at the surface means an agent is waiting, and **!** means it is blocked or Orca reported a failure. A leap marks a newly completed task. Use the pause button to stop motion without stopping agents.

Open **Orkit Pod** in the Orca sidebar. The focused workspace appears at the top. Agents that are waiting or blocked come first, followed by working and completed agents. Times show how long an agent has been in its current state or when it finished. If Orca supplies no title, Pod shows the provider and its position in the list.

- **New agent** opens a form. Choose Codex, Claude Code or Gemini, optionally write a task, then press **Start** to launch in a background terminal. The selected CLI must be set up in Orca.
- **Recent** shows supported sessions among the workspace’s ten most recent history entries. **Resume** checks the workspace and session again before opening a terminal. A running session stays in its existing terminal.

Pod requires Orca 1.4.313 or later. Its [Node.js worker](src/worker.ts) runs with your local account’s access. It requests workspace and agent status, session history and agent launch permissions. Session titles can include the beginning of a prompt. Pod fetches history only for Recent and Resume, and does not save prompts or session data itself.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.md) · [Installation](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [Permissions](orca-plugin.json)
