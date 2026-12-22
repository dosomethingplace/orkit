import { assert, test } from 'orca/testing'
import { activityFeed, attention, type Activity } from './activity'

const workspace = { workspaceId: 'here', displayName: 'Demo', branch: 'main', terminals: [] }
const finished = {
  terminalId: 't1',
  title: 'Check',
  agent: 'codex',
  state: 'done' as const,
  stateStartedAt: 42
}
// A Git worktree as a panel sees it: only workspaceListId matches the id from readContext,
// and the agent's clock differs slightly from the list's.
const worktree = { ...workspace, workspaceId: 'identity:abc' }
const failure = {
  workspaceId: 'repo::/path',
  workspaceListId: 'identity:abc',
  terminalId: 't1',
  paneKey: 'pane',
  receivedAt: 43,
  state: 'done' as const,
  mainAgent: { state: 'done' as const, outcome: 'failure' as const, stateStartedAt: 41 }
}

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

test('leaves the title empty when Orca has none or only repeats the agent', () => {
  const titles = (agent: string, ...titles: (string | null)[]) =>
    activityFeed()
      .snapshot(
        workspace,
        titles.map((title, i) => ({ ...finished, agent, title, terminalId: 't' + i }))
      )!
      .agents.map((a) => a.title)
  assert.deepEqual(titles('codex', null, 'Codex', 'codex'), ['', '', ''])
  // Claude Code names its terminal after itself until it knows the topic, behind a status sign.
  assert.deepEqual(titles('claude', '✳ Claude Code', '⠂ Claude Code', 'claude'), ['', '', ''])
  assert.deepEqual(titles('claude', '✳ Fix login', '⠐ Claude Code hooks', '#42 → done'), [
    'Fix login',
    'Claude Code hooks',
    '#42 → done'
  ])
  // Orca marks a resting Claude Code with an asterisk and a busy one with a period.
  assert.deepEqual(titles('claude', '* Claude Code', '. Claude Code', '* Fix login'), ['', '', 'Fix login'])
  assert.deepEqual(titles('claude', '.env cleanup', '*args rename', '... and more'), [
    '.env cleanup',
    '*args rename',
    '... and more'
  ])
})

test('reports a live failure in a Git worktree, only for its terminal and that run', () => {
  const feed = activityFeed()
  const states = (stateStartedAt: number) =>
    feed
      .snapshot(worktree, [
        { ...finished, stateStartedAt },
        { ...finished, terminalId: 't2' }
      ])!
      .agents.map((a) => a.state)
  assert.deepEqual(states(42), ['done', 'done'])
  feed.onStatus(failure)
  assert.deepEqual(states(42), ['failed', 'done'])
  assert.deepEqual(states(90), ['done', 'done'], 'a later run in the same terminal succeeded')
})

test('a chat has no terminal, so its failure follows the session', () => {
  let saved = {}
  const feed = activityFeed({}, (failures) => (saved = failures))
  const chat = { ...finished, terminalId: null, title: null, sessionId: 's1' }
  const states = (feed: ReturnType<typeof activityFeed>, stateStartedAt = 42) =>
    feed
      .snapshot(worktree, [{ ...chat, stateStartedAt }, { ...chat, sessionId: 's2' }])!
      .agents.map((a) => a.state)
  const { terminalId, ...report } = { ...failure, sessionId: 's1' }
  feed.onStatus(report)
  assert.deepEqual(states(feed), ['failed', 'done'])
  assert.deepEqual(states(activityFeed(saved)), ['failed', 'done'], 'remembered')
  assert.deepEqual(states(feed, 90), ['done', 'done'], 'a later run succeeded')
  feed.onStatus({ ...report, mainAgent: { ...failure.mainAgent, outcome: 'success' } })
  assert.deepEqual(states(feed), ['done', 'done'])
})

test('a new outcome replaces a failure, a report without an outcome does not', () => {
  const feed = activityFeed()
  const state = () => feed.snapshot(worktree, [finished])!.agents[0].state
  feed.onStatus(failure)
  feed.onStatus({ ...failure, mainAgent: undefined })
  assert.equal(state(), 'failed')
  feed.onStatus({ ...failure, mainAgent: { ...failure.mainAgent, outcome: 'success' } })
  assert.equal(state(), 'done')
})

test('a reopened panel remembers failures, but never the success that followed one', () => {
  let saved = {}
  activityFeed({}, (failures) => (saved = failures)).onStatus(failure)
  const reopened = activityFeed(JSON.parse(JSON.stringify(saved)))
  const state = (stateStartedAt: number) =>
    reopened.snapshot(worktree, [{ ...finished, stateStartedAt }])!.agents[0].state
  assert.equal(state(42), 'failed')
  assert.equal(state(90), 'done')
})

test('remembered failures stay bounded and drop the oldest first', () => {
  let saved: Record<string, number> = {}
  const feed = activityFeed({}, (failures) => (saved = failures))
  for (let i = 0; i < 300; i++) feed.onStatus({ ...failure, terminalId: 'term_' + i })
  assert.equal(Object.keys(saved).length, 256)
  assert.equal('term_0' in saved, false)
  assert.equal('term_299' in saved, true)
})

test('two agents that share a session still get a row each', () => {
  const twin = { ...finished, terminalId: null, sessionId: 'same' }
  const agents = activityFeed().snapshot(workspace, [twin, twin, twin])!.agents
  assert.equal(new Set(agents.map((a) => a.key)).size, 3)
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

test('waiting, blocked and failed agents need attention', () => {
  const states = ['waiting', 'blocked', 'failed', 'working', 'done'] as const
  const agent: Activity = { key: 'a', agent: 'Codex', state: 'done', since: 1, title: 'Build' }
  assert.deepEqual(
    states.filter((state) => attention({ ...agent, state })),
    ['waiting', 'blocked', 'failed']
  )
})
