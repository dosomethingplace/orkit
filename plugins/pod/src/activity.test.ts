import { assert, test } from 'orca/testing'
import { activityFeed } from './activity'

const workspace = { workspaceId: 'here', displayName: 'Demo', branch: 'main', terminals: [] }
test('shows the current task and clears on workspace close', () => {
  const feed = activityFeed()
  const entry = {
    terminalId: 't1',
    state: 'waiting' as const,
    title: 'Terminal',
    task: { title: 'Check icons' },
    agent: 'codex',
    stateStartedAt: 5
  }
  assert.deepEqual(feed.snapshot(workspace, [entry]), {
    id: 'here',
    name: 'Demo',
    agents: [{ key: 'terminal:t1', title: 'Check icons', agent: 'Codex', state: 'waiting', since: 5 }]
  })
  assert.equal(feed.snapshot(null, [entry]), null)
})

test('reports a live failure only for the matching terminal and status timestamp', () => {
  const feed = activityFeed()
  const task = {
    terminalId: 't1',
    title: 'Check',
    agent: 'codex',
    state: 'done' as const,
    stateStartedAt: 42
  }
  feed.onStatus({
    workspaceId: 'here',
    terminalId: 't1',
    paneKey: 'pane',
    receivedAt: 43,
    state: 'done',
    mainAgent: { state: 'done', outcome: 'failure', stateStartedAt: 42 }
  })
  const board = feed.snapshot(workspace, [task, { ...task, terminalId: 't2' }])
  assert.deepEqual(
    board?.agents.map((a) => a.state),
    ['failed', 'done']
  )
  assert.deepEqual(
    board?.agents.map((a) => a.agent),
    ['Codex · 1', 'Codex · 2']
  )
  assert.equal(feed.snapshot(workspace, [{ ...task, stateStartedAt: 90 }])?.agents[0].state, 'done')
})

test('a resumed session keeps its seed across terminals without exposing its session ID', () => {
  const feed = activityFeed()
  const task = {
    terminalId: 't1',
    sessionId: 'example-session',
    agent: 'codex',
    title: 'Example',
    state: 'working' as const,
    stateStartedAt: 22
  }
  const initial = feed.snapshot(workspace, [task])!.agents[0]
  assert.equal(typeof initial.seed, 'number')
  assert.equal(JSON.stringify(initial).includes('example-session'), false)
  const resumed = feed.snapshot(workspace, [
    { ...task, terminalId: null, state: 'done', title: 'Updated' }
  ])!.agents[0]
  assert.equal(resumed.seed, initial.seed)
  assert.equal(JSON.stringify(resumed).includes('example-session'), false)
  assert.ok(
    feed.snapshot(workspace, [{ ...task, sessionId: 'other-session' }])!.agents[0].seed !== initial.seed
  )
})
