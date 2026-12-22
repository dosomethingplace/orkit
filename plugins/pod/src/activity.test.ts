import { assert, test } from 'orca/testing'
import { activityFeed, attention, type Activity } from './activity'
import { traits } from './traits'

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

// A chat has no session ID until its agent has started, so neither the list nor an event names it.
const fresh = { terminalId: null, sessionId: null, title: null, agent: 'claude' }
const working = (stateStartedAt: number, sessionId: string | null = null) => ({
  ...fresh,
  sessionId,
  state: 'working' as const,
  stateStartedAt
})
const done = (stateStartedAt: number, sessionId: string | null = null) => ({
  ...working(stateStartedAt, sessionId),
  state: 'done' as const
})
const heard = (
  paneKey: string,
  state: 'working' | 'waiting' | 'done',
  stateStartedAt: number,
  details: { outcome?: 'failure' | 'success'; sessionId?: string; workspaceListId?: string } = {}
) => {
  const { outcome, ...rest } = details
  return {
    workspaceId: 'repo::/path',
    workspaceListId: 'identity:abc',
    paneKey,
    receivedAt: stateStartedAt + 1,
    state,
    mainAgent: { state, stateStartedAt, ...(outcome ? { outcome } : {}) },
    ...rest
  }
}
const look = (feed: ReturnType<typeof activityFeed>, ...agents: ReturnType<typeof working | typeof done>[]) =>
  feed.snapshot(worktree, agents)!.agents
const who = (a: Activity) => a.key + ' ' + traits(a).name + ' ' + traits(a).coat.name

test('a chat that fails before it has a session needs attention until it works again', () => {
  let saved = {}
  const feed = activityFeed({}, (failures) => (saved = failures))
  const states = (...agents: Parameters<typeof look>[1][]) => look(feed, ...agents).map((a) => a.state)
  assert.deepEqual(states(done(100), done(50)), ['done', 'done'])
  feed.onStatus(heard('a', 'done', 100, { outcome: 'failure' }))
  assert.deepEqual(states(done(100), done(50)), ['failed', 'done'])
  assert.equal(look(activityFeed(saved), done(100))[0].state, 'failed', 'remembered')
  assert.deepEqual(states(done(100, 's1'), done(50)), ['failed', 'done'], 'also once it has a session')
  assert.deepEqual(states(working(200, 's1'), done(50)), ['working', 'done'])
  assert.deepEqual(states(done(300, 's1'), done(50)), ['done', 'done'])
})

test('a failure without a session marks nobody when it is unclear whose it is', () => {
  const states = (event: ReturnType<typeof heard>, ...agents: Parameters<typeof look>[1][]) => {
    const feed = activityFeed()
    feed.onStatus(event)
    return look(feed, ...agents).map((a) => a.state)
  }
  const event = heard('a', 'done', 100, { outcome: 'failure' })
  assert.deepEqual(states(event, done(100), done(100)), ['done', 'done'], 'two finished at once')
  assert.deepEqual(states(event, done(100, 's1'), done(100)), ['done', 'done'], 'one got a session since')
  assert.deepEqual(states(event, done(5000)), ['done'], 'another run')
  assert.deepEqual(states(event, done(101)), ['done'], 'a neighbor that finished a moment later')
  assert.deepEqual(states({ ...event, workspaceListId: 'identity:other' }, done(100)), ['done'])
  const terminal = activityFeed()
  terminal.onStatus(event)
  assert.equal(terminal.snapshot(worktree, [{ ...finished, stateStartedAt: 100 }])!.agents[0].state, 'done')
  // The one that failed closes, which leaves a single chat with that start time.
  let saved = {}
  const closing = activityFeed({}, (failures) => (saved = failures))
  closing.onStatus(event)
  look(closing, done(100), done(100))
  assert.equal(look(closing, done(100))[0].state, 'done')
  assert.deepEqual(saved, {})
  // The one that failed works again, which leaves a single chat with that start time.
  const feed = activityFeed()
  feed.onStatus(event)
  feed.onStatus(heard('a', 'working', 200))
  assert.deepEqual(look(feed, working(200), done(100)).map((a) => a.state), ['working', 'done'])
})

// Orca's storage, as text the way a browser keeps it.
const shelf = () => {
  let text = '{}'
  return {
    recall: () => JSON.parse(text),
    remember: (kin: Record<string, number>) => void (text = JSON.stringify(kin)),
    text: () => text
  }
}
const alone = (row: Parameters<typeof look>[1]) => who(look(activityFeed(), row)[0])

test('a chat stays the same companion when it gets a session, also in a reopened panel', () => {
  const kinship = shelf()
  const feed = activityFeed({}, undefined, kinship)
  const [before] = look(feed, working(100))
  const [same] = look(feed, working(100, 's1'))
  assert.equal(who(same), who(before))
  assert.equal(who(look(feed, done(200, 's1'))[0]), who(before))
  const reopened = activityFeed({}, undefined, kinship)
  assert.equal(who(look(reopened, done(200, 's1'))[0]), who(before), 'reopened')
  const [terminal] = reopened.snapshot(worktree, [{ ...done(300, 's1'), terminalId: 't1' }])!.agents
  assert.equal(terminal.seed, before.seed, 'also in a terminal')
  assert.equal((JSON.stringify(same) + kinship.text()).includes('s1'), false)
  // Also when it changes state in the same moment, and when nothing can be stored.
  const quick = activityFeed()
  quick.onStatus(heard('a', 'working', 100))
  const [started] = look(quick, working(100))
  quick.onStatus(heard('a', 'done', 200, { sessionId: 's2' }))
  assert.equal(who(look(quick, done(200, 's2'))[0]), who(started))
  assert.equal(who(look(quick, done(300, 's2'))[0]), who(started))
})

test('a session never takes over the companion of a chat that was closed', () => {
  // Orca sends no event when a chat closes, so both changes can show in one list.
  for (const event of [true, false]) {
    const kinship = shelf()
    const feed = activityFeed({}, undefined, kinship)
    const [closed] = look(feed, working(100))
    if (event) feed.onStatus(heard('old', 'working', 900, { sessionId: 'old' }))
    const [opened] = look(feed, working(900, 'old'))
    assert.notEqual(who(opened), who(closed))
    assert.equal(who(opened), alone(working(900, 'old')))
    assert.equal(kinship.text(), '{}', 'nothing is stored')
  }
})

test('chats without a session keep their names when Orca lists them in another order', () => {
  const feed = activityFeed()
  feed.onStatus(heard('a', 'working', 100))
  feed.onStatus(heard('b', 'working', 200))
  const [b, a] = look(feed, working(200), working(100)).map(who)
  assert.notEqual(a, b)
  feed.onStatus(heard('a', 'done', 300))
  assert.deepEqual(look(feed, done(300), working(200)).map(who), [a, b])
  feed.onStatus(heard('b', 'done', 400, { sessionId: 's2' }))
  assert.deepEqual(look(feed, done(400, 's2'), done(300)).map(who), [b, a])
  assert.deepEqual(look(feed, done(400, 's2')).map(who), [b], 'and when one closes')
})

test('events tell apart chats that change together, and a closed chat from its successor', () => {
  const feed = activityFeed()
  feed.onStatus(heard('a', 'working', 100))
  feed.onStatus(heard('b', 'working', 200))
  const [b, a] = look(feed, working(200), working(100)).map(who)
  feed.onStatus(heard('b', 'done', 300, { sessionId: 'sb' }))
  feed.onStatus(heard('a', 'done', 400))
  assert.deepEqual(look(feed, done(400), done(300, 'sb')).map(who), [a, b])
  // Orca sends no event when a chat closes.
  feed.onStatus(heard('c', 'working', 500))
  const [c] = look(feed, working(500), done(300, 'sb')).map(who)
  assert.ok(c !== a && c !== b)
})

test('a pane once known stays known while another chat shares its start time', () => {
  const feed = activityFeed()
  feed.onStatus(heard('a', 'working', 100))
  const [a] = look(feed, working(100)).map(who)
  feed.onStatus(heard('b', 'working', 100, { workspaceListId: 'identity:other' }))
  assert.deepEqual(look(feed, working(100)).map(who), [a])
  feed.onStatus(heard('a', 'done', 300))
  assert.deepEqual(look(feed, done(300)).map(who), [a])
})

test('without a clue, chats that change together never take each other’s name', () => {
  const feed = activityFeed()
  const before = look(feed, working(200), working(100)).map(who)
  const after = look(feed, done(400, 's1'), done(300, 's2')).map(who)
  assert.equal(new Set([...before, ...after]).size, 4)
})

test('chats that share their start time keep apart when one of them gets a session', () => {
  const kinship = shelf()
  const feed = activityFeed({}, undefined, kinship)
  const before = look(feed, done(500), done(500)).map((a) => a.key)
  assert.equal(new Set(before).size, 2)
  assert.deepEqual(look(feed, done(500), done(500)).map((a) => a.key), before, 'nothing changed')
  // Only one of them has reported, which does not tell which row it is.
  feed.onStatus(heard('a', 'done', 500, { sessionId: 's1' }))
  const after = look(feed, done(500, 's1'), done(500)).map((a) => a.key)
  assert.equal(new Set([...before, ...after]).size, 4)
  assert.equal(kinship.text(), '{}')
  assert.deepEqual(look(feed, done(500, 's1'), done(500)).map((a) => a.key), after)
})

test('a chat of another agent that started in the same moment is somebody else', () => {
  const feed = activityFeed()
  const [claude] = look(feed, working(100))
  const [codex] = look(feed, { ...working(100, 's1'), agent: 'codex' })
  assert.notEqual(codex.key, claude.key)
})

test('the companions of sessions in use are stored longest, whatever another window stores', () => {
  const kinship = shelf()
  const one = activityFeed({}, undefined, kinship)
  const other = activityFeed({}, undefined, kinship)
  const [mine] = look(one, working(1))
  look(one, working(1, 'mine'))
  for (let i = 0; i < 400; i++) {
    look(other, working(1000 + i))
    look(other, working(1000 + i, 'theirs' + i))
    if (i % 100 === 0) look(one, done(2000 + i, 'mine'))
  }
  const later = activityFeed({}, undefined, kinship)
  assert.equal(who(look(later, done(3000, 'mine'))[0]), who(mine))
  assert.equal(Object.keys(kinship.recall()).length, 256)
})

test('a list that failed to load does not make Pod forget who is who', () => {
  const feed = activityFeed()
  const [before] = look(feed, working(100))
  assert.deepEqual(feed.snapshot(worktree)!.agents, [])
  assert.equal(who(look(feed, working(100, 's1'))[0]), who(before))
})

// An agent in a terminal, which Orca may list without its terminal or, after a restart, with a new one.
test('a failure stays with its session when the terminal is missing or new', () => {
  let saved = {}
  const feed = activityFeed({}, (failures) => (saved = failures))
  const state = (row: object, from = feed) =>
    from.snapshot(worktree, [{ ...finished, sessionId: 's1', ...row }])!.agents[0].state
  const report = { ...failure, sessionId: 's1' }
  feed.onStatus(report)
  for (const from of [feed, activityFeed(JSON.parse(JSON.stringify(saved)))]) {
    assert.equal(state({}, from), 'failed')
    assert.equal(state({ terminalId: null }, from), 'failed', 'missing')
    assert.equal(state({ terminalId: 't9' }, from), 'failed', 'new')
    assert.equal(state({ sessionId: null }, from), 'failed', 'the terminal alone still tells')
    assert.equal(state({ stateStartedAt: 90 }, from), 'done', 'a later run succeeded')
  }
  // It works again, in its new terminal.
  const again = { state: 'working' as const, stateStartedAt: 60 }
  feed.onStatus({ ...report, terminalId: 't9', receivedAt: 61, state: 'working', mainAgent: again })
  assert.deepEqual([state({}), state({ terminalId: 't9' }), state({ sessionId: null })], Array(3).fill('done'))
  assert.deepEqual(saved, {})
})

test('an event without a terminal still tells which session failed, and that it works again', () => {
  const feed = activityFeed()
  const { terminalId, ...report } = { ...failure, sessionId: 's1' }
  const state = () => feed.snapshot(worktree, [{ ...finished, sessionId: 's1' }])!.agents[0].state
  feed.onStatus(report)
  assert.equal(state(), 'failed')
  feed.onStatus({ ...report, terminalId })
  assert.equal(state(), 'failed')
  feed.onStatus({ ...report, mainAgent: { state: 'working', stateStartedAt: 60 } })
  assert.equal(state(), 'done')
})

test('one session in two terminals: work in one leaves the failure of the other', () => {
  const first = { ...finished, sessionId: 's1' }
  // The second terminal reports before or after Orca lists it, and then works or fails too.
  for (const listed of [true, false])
    for (const state of ['working', 'done'] as const) {
      let saved = {}
      const feed = activityFeed({}, (failures) => (saved = failures))
      const states = (rows: (typeof first | (Omit<typeof first, 'state'> & { state: typeof state }))[]) =>
        feed.snapshot(worktree, rows)!.agents.map((a) => a.state)
      const report = { ...failure, sessionId: 's1' }
      feed.onStatus(report)
      assert.deepEqual(states(listed ? [first, { ...first, terminalId: 't2' }] : [first]).slice(0, 1), ['failed'])
      const outcome = state === 'done' ? { outcome: 'failure' as const } : {}
      const mainAgent = { state, stateStartedAt: 60, ...outcome }
      feed.onStatus({ ...report, terminalId: 't2', receivedAt: 61, state, mainAgent })
      const second = { ...first, terminalId: 't2', state, stateStartedAt: 60 }
      const both = ['failed', state === 'done' ? 'failed' : 'working']
      assert.deepEqual(states([first, second]), both)
      assert.deepEqual(states([first]), ['failed'], 'also once the second one is closed')
      const reopened = activityFeed(JSON.parse(JSON.stringify(saved)))
      assert.equal(reopened.snapshot(worktree, [first, second])!.agents[0].state, 'failed', 'remembered')
      // The first one works again itself.
      feed.onStatus({ ...report, state: 'working', mainAgent: { state: 'working', stateStartedAt: 70 } })
      assert.equal(states([first, second])[0], 'done')
    }
})

test('a list without the number of a terminal does not decide whose failure it was', () => {
  const first = { ...finished, sessionId: 's1' }
  const working = { state: 'working' as const, stateStartedAt: 60 }
  const second = { ...first, ...working, terminalId: 't2' }
  const report = { ...failure, sessionId: 's1' }
  for (const [next, expected] of [
    [[first, second], ['failed', 'working']],
    // Beside a chat that stays without a number, the first terminal still counts.
    [[first, second, { ...first, terminalId: null }], ['failed', 'working', 'done']],
    [[second], ['working']]
  ] as const) {
    let saved = {}
    const feed = activityFeed({}, (failures) => (saved = failures))
    const states = (rows: Parameters<typeof feed.snapshot>[1]) =>
      feed.snapshot(worktree, rows)!.agents.map((a) => a.state)
    feed.onStatus(report)
    feed.onStatus({ ...report, terminalId: 't2', receivedAt: 61, state: 'working', mainAgent: working })
    assert.deepEqual(states([{ ...first, terminalId: null }, second]), ['done', 'working'])
    assert.deepEqual(states([...next]), expected)
    assert.deepEqual(Object.keys(saved), next.length > 1 ? ['t1'] : [], 'and nothing is kept for nobody')
  }
})

test('a failure that moved on does not stay behind, and a new one in the old terminal counts', () => {
  const feed = activityFeed()
  const states = (rows: Parameters<typeof feed.snapshot>[1]) =>
    feed.snapshot(worktree, rows)!.agents.map((a) => a.state)
  const report = { ...failure, sessionId: 's1' }
  const working = { state: 'working' as const, stateStartedAt: 60 }
  const elsewhere = { ...report, terminalId: 't9', receivedAt: 61, state: 'working' as const, mainAgent: working }
  feed.onStatus(report)
  feed.onStatus(elsewhere)
  // Whoever is in the old terminal now, nothing says that it is the session that failed.
  const unknown = { ...finished, sessionId: null }
  assert.deepEqual(states([unknown, { ...finished, ...working, terminalId: 't9', sessionId: 's1' }]), ['done', 'working'])

  feed.onStatus(report)
  feed.onStatus(elsewhere)
  feed.onStatus({ ...report, receivedAt: 80 })
  assert.deepEqual(states([unknown]), ['failed'])
})

test('a failure never moves to another agent in the same terminal', () => {
  const feed = activityFeed()
  feed.onStatus({ ...failure, sessionId: 's1' })
  const states = (...rows: object[]) =>
    feed.snapshot(worktree, rows.map((row) => ({ ...finished, ...row })))!.agents.map((a) => a.state)
  // A resumed session can have finished before the failure.
  assert.deepEqual(states({ sessionId: 's2', stateStartedAt: 10 }), ['done'])
  assert.deepEqual(states({ sessionId: 's2', stateStartedAt: 10 }, { sessionId: 's1', terminalId: 't9' }), [
    'done',
    'failed'
  ])
  // Two terminals show the same session, so only the terminal tells which of them failed.
  assert.deepEqual(states({ sessionId: 's1' }, { sessionId: 's1', terminalId: 't2' }), ['failed', 'done'])
})

test('failures stored by Pod 0.12.0, or damaged ones, are read without trouble', () => {
  const state = (saved: any, row: object = {}) =>
    activityFeed(saved).snapshot(worktree, [{ ...finished, sessionId: 's1', ...row }])!.agents[0].state
  assert.equal(state({ t1: 43 }), 'failed')
  assert.equal(state({ s1: 43 }, { terminalId: null }), 'failed')
  assert.equal(state({ t1: 43 }, { stateStartedAt: 90 }), 'done')
  for (const value of [null, 'x', {}, [], [null], true])
    for (const id of ['t1', 's1']) assert.equal(state({ [id]: value }), 'done', JSON.stringify(value))
  assert.equal(state('nonsense'), 'done')
})

test('a pane keeps its session when an event leaves it out', () => {
  const feed = activityFeed()
  feed.onStatus(heard('a', 'working', 100))
  const [before] = look(feed, working(100)).map(who)
  feed.onStatus(heard('a', 'waiting', 200, { sessionId: 's1' }))
  feed.onStatus(heard('a', 'working', 300))
  // The list is a step behind the events.
  assert.deepEqual(look(feed, done(200, 's1')).map(who), [before])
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
  let saved: Record<string, unknown> = {}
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
