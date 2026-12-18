# Orkit Pod

<p align="center">
  <strong>English</strong> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a>
</p>

<h3 align="center">Automate everything. Watch it all day.</h3>

![Orkit Pod in Deep and Salt, with swimming orcas, waiting ripples and resting bubbles](images/cover.png)

Every agent gets an orca with a randomly assigned body color, markings and swimming style. Select one to see its name, personality and accessories. The same session ID brings back the same companion, even in another terminal. Without a session ID, Pod uses the terminal ID or, as a last resort, the position in the list.

New companions swim in from the left and head right with the pod. At the surface, **?** means the agent is waiting for input. A companion with **!** trails behind when work is blocked or Orca reports a failure. Orange rings repeat while an agent waits for input. When work finishes, two mint rings spread from the companion as it fades in place. The task stays in the list. Select a companion or task for details. Pause stops only the animation.

Completed companions rest in bubbles along the left edge while Orca lists them. Hover over a face to wake it and see its last task. When work resumes, ripples spread from the bubble as the companion swims out.

Open **Orkit Pod** in the Orca sidebar. The focused workspace appears at the top. Agents that are waiting or blocked come first, followed by working and completed agents. Times show how long an agent has been in its current state or when it finished. If Orca supplies no title, Pod shows the provider and its position in the list.

Pod requires Orca 1.4.313 or later. It runs in a sandboxed panel with read-only access to the workspace and agent status. It never reads session history, starts agents or resumes sessions.

[Orkit](https://github.com/qpwoei0123/orkit/blob/main/README.md) · [Installation](https://github.com/qpwoei0123/orkit/blob/main/INSTALL.md) · [Permissions](orca-plugin.json)
