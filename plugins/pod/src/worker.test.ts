import { assert, mockHost, mountWorker, test } from 'orca/testing'
import * as main from './worker'

const workspace = { workspaceId: 'here', displayName: 'Demo', branch: 'main', terminals: [] }
const session = {
  hostId: 'local',
  branch: 'main',
  createdAt: 5,
  messageCount: 2,
  totalTokens: 42,
  workspaceId: 'here',
  agent: 'codex',
  title: 'Previous',
  sessionId: 's1',
  updatedAt: 10,
  running: false
}

async function fixture() {
  const host = mockHost({
    capabilities: ['workspace:read', 'agent:read', 'history:read', 'agent:launch'],
    results: {
      'workspace.readContext': workspace,
      'agents.list': {
        agents: [
          {
            terminalId: 't1',
            state: 'waiting',
            title: 'Terminal',
            task: { title: 'Check icons' },
            agent: 'codex',
            stateStartedAt: 5
          }
        ]
      },
      'agent.listSessions': {
        truncated: false,
        sessions: [session, { ...session, workspaceId: 'other', sessionId: 's2' }]
      },
      'agent.launch': { terminalId: 't1' },
      'agent.resume': { started: true, terminalId: 't2' }
    }
  })
  return {
    host,
    worker: await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  }
}

test('shows the workspace task without reading history and clears on close', async () => {
  const { host, worker } = await fixture()
  assert.deepEqual(await worker.request('pod.board'), {
    id: 'here',
    name: 'Demo',
    agents: [{ key: 'terminal:t1', title: 'Check icons', agent: 'Codex', state: 'waiting', since: 5 }]
  })
  assert.deepEqual(host.callsOf('agent.listSessions'), [])
  // Orca delivers current context once on subscription, then once for each change.
  assert.deepEqual(worker.posts, [{ event: 'pod.changed', payload: { workspace: true } }])
  host.respond('workspace.readContext', null)
  await worker.emit('workspace.changed', { context: null })
  assert.deepEqual(worker.posts.slice(1), [{ event: 'pod.changed', payload: { workspace: true } }])
  assert.equal(await worker.request('pod.board'), null)
  await worker.deactivate()
})

test('launch is explicit and rejects stale workspaces and unknown providers', async () => {
  const { host, worker } = await fixture()
  const input = { id: 'here', agent: 'claude', prompt: '  Review  ' } as const
  await assert.rejects(worker.request('pod.start', { ...input, id: 'old' }))
  // @ts-expect-error A forged request bypasses the panel's provider choices.
  await assert.rejects(worker.request('pod.start', { ...input, agent: 'unknown' }))
  await worker.request('pod.start', input)
  assert.deepEqual(host.callsOf('agent.launch'), [
    { workspaceId: 'here', agent: 'claude', prompt: 'Review' }
  ])
  await worker.deactivate()
})

test('only resumes a recent session in this workspace and skips running sessions', async () => {
  const { host, worker } = await fixture()
  const input = { id: 'here', sessionId: 's1', agent: 'codex' } as const
  assert.deepEqual(await worker.request('pod.history', { id: 'here' }), [
    { agent: 'codex', title: 'Previous', sessionId: 's1', updatedAt: 10, running: false }
  ])
  await assert.rejects(worker.request('pod.resume', { ...input, sessionId: 's2' }))
  assert.deepEqual(await worker.request('pod.resume', input), { started: true })
  host.respond('agent.listSessions', { truncated: false, sessions: [{ ...session, running: true }] })
  assert.deepEqual(await worker.request('pod.resume', input), { started: false })
  assert.deepEqual(host.callsOf('agent.resume'), [
    { workspaceId: 'here', agent: 'codex', sessionId: 's1' }
  ])
  await worker.deactivate()
})

test('reports a live failure only for the matching terminal and status timestamp', async () => {
  const { host, worker } = await fixture()
  const task = { terminalId: 't1', title: 'Check', agent: 'codex', state: 'done', stateStartedAt: 42 }
  host.respond('agents.list', { agents: [task, { ...task, terminalId: 't2' }] })
  await worker.emit('agent.status.changed', {
    workspaceId: 'here',
    terminalId: 't1',
    paneKey: 'pane',
    receivedAt: 43,
    state: 'done',
    mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 42 }
  })
  const board = await worker.request('pod.board')
  assert.deepEqual(
    board?.agents.map((a) => a.state),
    ['failed', 'done']
  )
  assert.deepEqual(
    board?.agents.map((a) => a.agent),
    ['Codex · 1', 'Codex · 2']
  )
  host.respond('agents.list', { agents: [{ ...task, stateStartedAt: 90 }] })
  assert.equal((await worker.request('pod.board'))?.agents[0].state, 'done')
  await worker.deactivate()
})

test('a resumed session keeps its seed across terminals without exposing its session ID', async () => {
  const { host, worker } = await fixture()
  const task = {
    terminalId: 't1',
    sessionId: 'example-session',
    agent: 'codex',
    title: 'Example',
    state: 'working',
    stateStartedAt: 22
  }
  host.respond('agents.list', { agents: [task] })
  const initial = (await worker.request('pod.board'))!.agents[0]
  assert.equal(typeof initial.seed, 'number')
  assert.equal(JSON.stringify(initial).includes('example-session'), false)
  host.respond('agents.list', {
    agents: [{ ...task, terminalId: null, state: 'done', title: 'Updated' }]
  })
  const resumed = (await worker.request('pod.board'))!.agents[0]
  assert.equal(resumed.seed, initial.seed)
  assert.equal(JSON.stringify(resumed).includes('example-session'), false)
  host.respond('agents.list', { agents: [{ ...task, sessionId: 'other-session' }] })
  assert.ok((await worker.request('pod.board'))!.agents[0].seed !== initial.seed)
  await worker.deactivate()
})
