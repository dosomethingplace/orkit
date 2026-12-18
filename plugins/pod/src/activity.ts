import { hash } from './traits'
import type { HostResult, PluginEvents } from 'orca/host'
import type { Board } from './protocol'

function displayName(agent: string | null) {
  if (agent === 'codex') return 'Codex'
  if (agent === 'claude') return 'Claude Code'
  if (agent === 'gemini') return 'Gemini'
  return agent || 'Agent'
}

export function activityFeed() {
  // Only live status events carry the outcome. Never infer failure from a waiting terminal.
  const failures = new Map<string, number>()
  function onStatus(event: PluginEvents['agent.status.changed']) {
    if (event.terminalId) {
      const key = JSON.stringify([event.workspaceId, event.terminalId])
      failures.delete(key)
      if (event.mainAgent?.outcome === 'failure' && event.mainAgent.state === 'done') {
        failures.set(key, event.mainAgent.stateStartedAt)
        if (failures.size > 256) failures.delete(failures.keys().next().value!)
      }
    }
  }
  function snapshot(
    ws: HostResult<'workspace.readContext'>,
    agents: HostResult<'agents.list'>['agents']
  ): Board | null {
    if (!ws) return null
    const id = ws.workspaceId || ws.displayName + '@' + ws.branch
    const counts = new Map<string, number>()
    for (const a of agents) {
      const name = displayName(a.agent)
      counts.set(name, (counts.get(name) || 0) + 1)
    }
    return {
      id,
      name: ws.displayName,
      agents: agents.map((a, index) => {
        const seed = a.sessionId ? hash(JSON.stringify([a.agent, a.sessionId])) : undefined
        return {
          ...(seed !== undefined ? { seed } : {}),
          key: a.terminalId
            ? 'terminal:' + a.terminalId
            : a.sessionId
              ? 'session:' + seed
              : 'slot:' + index,
          title: (
            a.task?.title ||
            a.title ||
            ws.terminals.find((t) => t.id === a.terminalId)?.title ||
            displayName(a.agent) + ' · ' + (index + 1)
          ).slice(0, 160),
          agent:
            displayName(a.agent) + (counts.get(displayName(a.agent))! > 1 ? ' · ' + (index + 1) : ''),
          state:
            a.state === 'done' && failures.get(JSON.stringify([id, a.terminalId])) === a.stateStartedAt
              ? ('failed' as const)
              : a.state,
          since: a.stateStartedAt
        }
      })
    }
  }
  return { onStatus, snapshot }
}
