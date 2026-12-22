import { hash } from './traits'
import type { HostResult, PluginEvents } from 'orca/host'

export type Activity = {
  key: string
  seed?: number
  title: string
  agent: string
  state: 'waiting' | 'blocked' | 'working' | 'done' | 'failed'
  since: number
}
export type Board = { id: string; name: string; agents: Activity[] }

// Orca reports either state when an agent needs a person. Which one appears depends on the agent.
export const asking = (a: Activity) => a.state === 'waiting' || a.state === 'blocked'
export const attention = (a: Activity) => asking(a) || a.state === 'failed'

function displayName(agent: string | null) {
  if (agent === 'codex') return 'Codex'
  if (agent === 'claude') return 'Claude Code'
  if (agent === 'gemini') return 'Gemini'
  return agent || 'Agent'
}

export function activityFeed(
  saved: Record<string, number> = {},
  save: (failures: Record<string, number>) => void = () => {}
) {
  // Only live events carry the outcome, so keep the time each terminal was last seen failing.
  // Match on the terminal: an event names its workspace by a different id than readContext does.
  const failures = new Map(Object.entries(saved))
  function onStatus({ terminalId, mainAgent, receivedAt }: PluginEvents['agent.status.changed']) {
    if (!terminalId || !mainAgent) return
    const failed = mainAgent.state === 'done' && mainAgent.outcome === 'failure'
    if (!failures.delete(terminalId) && !failed) return
    if (failed) failures.set(terminalId, receivedAt)
    if (failures.size > 256) failures.delete(failures.keys().next().value!)
    save(Object.fromEntries(failures))
  }
  function snapshot(
    ws: HostResult<'workspace.readContext'>,
    agents: HostResult<'agents.list'>['agents']
  ): Board | null {
    if (!ws) return null
    const keys = new Set<string>()
    return {
      id: ws.workspaceId || ws.displayName + '@' + ws.branch,
      name: ws.displayName,
      agents: agents.map((a, index) => {
        const seed = a.sessionId ? hash(JSON.stringify([a.agent, a.sessionId])) : undefined
        let key = a.terminalId
          ? 'terminal:' + a.terminalId
          : a.sessionId
            ? 'session:' + seed
            : 'slot:' + index
        if (keys.has(key)) key += ':' + index
        keys.add(key)
        // A later run in the same terminal starts after the failure was received.
        const failed = a.state === 'done' && a.stateStartedAt <= (failures.get(a.terminalId ?? '') ?? -1)
        return {
          ...(seed !== undefined ? { seed } : {}),
          key,
          title: (
            a.task?.title ||
            a.title ||
            ws.terminals.find((t) => t.id === a.terminalId)?.title ||
            displayName(a.agent)
          ).slice(0, 160),
          agent: displayName(a.agent),
          state: failed ? 'failed' : a.state,
          since: a.stateStartedAt
        }
      })
    }
  }
  return { onStatus, snapshot }
}
