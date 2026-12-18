import { hash } from './traits'
import type { OrcaWorkerApi } from 'orca/worker'
import type { Agent, Session } from './protocol'

function displayName(agent: string | null) {
  if (agent === 'codex') return 'Codex'
  if (agent === 'claude') return 'Claude Code'
  if (agent === 'gemini') return 'Gemini'
  return agent || 'Agent'
}

function supported(agent: string): agent is Agent {
  return agent === 'codex' || agent === 'claude' || agent === 'gemini'
}

export default function activate(orca: OrcaWorkerApi): void {
  const context = () => orca.host.call('workspace.readContext')
  async function checkWorkspace(id: string) {
    if (!id || (await context())?.workspaceId !== id) throw new Error('Workspace changed. Refresh Pod.')
  }

  // Only live status events carry the outcome. Never infer failure from a waiting terminal.
  const failures = new Map<string, number>()
  orca.events.on('agent.status.changed', (event) => {
    if (event.terminalId) {
      const key = JSON.stringify([event.workspaceId, event.terminalId])
      failures.delete(key)
      if (event.mainAgent?.outcome === 'failure' && event.mainAgent.state === 'done') {
        failures.set(key, event.mainAgent.stateStartedAt)
        if (failures.size > 256) failures.delete(failures.keys().next().value!)
      }
    }
    orca.panels.post('pod.changed', { workspace: false })
  })
  orca.events.on('workspace.changed', () => orca.panels.post('pod.changed', { workspace: true }))

  orca.panels.handle('pod.board', async () => {
    const ws = await context()
    if (!ws) return null
    const id = ws.workspaceId || ''
    const { agents } = await orca.host.call('agents.list', id ? { workspaceId: id } : {})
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
  })

  async function history(id: string): Promise<Session[]> {
    await checkWorkspace(id)
    const { sessions } = await orca.host.call('agent.listSessions', { workspaceId: id, limit: 10 })
    return sessions.flatMap(({ workspaceId, agent, sessionId, title, updatedAt, running }) =>
      workspaceId === id && supported(agent)
        ? [{ agent, sessionId, title: title.slice(0, 120) || 'Untitled session', updatedAt, running }]
        : []
    )
  }
  orca.panels.handle('pod.history', ({ id }) => history(id))

  let busy = false
  async function exclusive(run: () => Promise<{ started: boolean }>) {
    if (busy) throw new Error('An agent is already starting.')
    busy = true
    try {
      return await run()
    } finally {
      busy = false
    }
  }

  orca.panels.handle('pod.start', ({ id, agent, prompt }) =>
    exclusive(async () => {
      if (!supported(agent) || typeof prompt !== 'string' || prompt.length > 4000)
        throw new Error('Invalid launch request.')
      await checkWorkspace(id)
      const text = prompt.trim()
      await orca.host.call('agent.launch', { workspaceId: id, agent, ...(text ? { prompt: text } : {}) })
      return { started: true }
    })
  )

  orca.panels.handle('pod.resume', ({ id, agent, sessionId }) =>
    exclusive(async () => {
      const session = (await history(id)).find((s) => s.agent === agent && s.sessionId === sessionId)
      if (!session) throw new Error('Session unavailable. Reopen Recent.')
      if (session.running) return { started: false }
      await checkWorkspace(id)
      const { started } = await orca.host.call('agent.resume', { workspaceId: id, agent, sessionId })
      return { started }
    })
  )
}
