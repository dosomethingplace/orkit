import { hash } from './traits'
import type { HostResult, PluginEvents } from 'orca/host'

export type Activity = {
  key: string
  seed?: number
  // Empty when Orca has no title, as for a chat nobody has named.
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

// Agents put a status sign before their terminal title, such as ✳ or a spinner. Pod shows the status.
// The plain signs * and . count only before a space, so .env stays whole.
const bare = (title: string) =>
  title.replace(/^(?:[✳✦⏲◇✋▲◐-◓\u2800-\u28ff\ufe0f\s]|[*.]\s)+/, '').trim()

export function activityFeed(
  saved: Record<string, number> = {},
  save: (failures: Record<string, number>) => void = () => {}
) {
  // Only live events carry the outcome, so keep the time each agent was last seen failing.
  // Match on its terminal, or on its session for a chat, which has no terminal. An event names its
  // workspace by a different id than readContext does.
  const failures = new Map(Object.entries(saved))
  function onStatus(event: PluginEvents['agent.status.changed']) {
    const { mainAgent, receivedAt } = event
    const id = event.terminalId || event.sessionId
    if (!id || !mainAgent) return
    const failed = mainAgent.state === 'done' && mainAgent.outcome === 'failure'
    if (!failures.delete(id) && !failed) return
    if (failed) failures.set(id, receivedAt)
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
        // A later run of the same agent starts after the failure was received.
        const failedAt = failures.get(a.terminalId || a.sessionId || '') ?? -1
        const failed = a.state === 'done' && a.stateStartedAt <= failedAt
        const agent = displayName(a.agent)
        const title = bare(
          a.task?.title || a.title || ws.terminals.find((t) => t.id === a.terminalId)?.title || ''
        )
        const repeats = [agent, a.agent].some((name) => name?.toLowerCase() === title.toLowerCase())
        return {
          ...(seed !== undefined ? { seed } : {}),
          key,
          // The row names the agent anyway, so its name alone is no title.
          title: repeats ? '' : title.slice(0, 160),
          agent,
          state: failed ? 'failed' : a.state,
          since: a.stateStartedAt
        }
      })
    }
  }
  return { onStatus, snapshot }
}
