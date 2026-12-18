import { defineCheck } from 'orca/testing'

const workspace = { workspaceId: 'demo', displayName: 'Orkit', branch: 'main', terminals: [] }
const now = Date.now()
const agents = [
  { agent: 'Codex', title: 'Review the release plan', state: 'waiting', stateStartedAt: now - 94000, terminalId: 'one' },
  { agent: 'Claude', title: 'Refine the sidebar', state: 'working', stateStartedAt: now - 747000, terminalId: 'two' },
  { agent: 'Gemini', title: 'Check icon contrast', state: 'done', stateStartedAt: now - 240000, terminalId: 'three' }
]
export default defineCheck({
  busy: { results: { 'workspace.readContext': workspace, 'agents.list': { agents } } },
  empty: { results: { 'workspace.readContext': workspace, 'agents.list': { agents: [] } } },
  closed: { results: { 'workspace.readContext': null } }
})
