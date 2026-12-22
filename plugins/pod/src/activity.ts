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
type Workspace = HostResult<'workspace.readContext'>
export const placeOf = (ws: Workspace) => ws && (ws.workspaceId || ws.displayName + '@' + ws.branch)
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

type Row = HostResult<'agents.list'>['agents'][number]
type Kept = Record<string, number>
// When a failure was received. One kept by its terminal also names the session, if the event did.
type Failure = number | [at: number, session: string]
type Failures = Record<string, Failure>
// A chat as Pod last saw it. Its pane is known once an event has told.
type Chat = Pick<Row, 'agent' | 'stateStartedAt'> & {
  seed: number
  // The seed of its session, once it has one.
  own?: number
  pane?: string
}

const seedOf = (...identity: unknown[]) => hash(JSON.stringify(identity))
// Maps keep their order, so this drops the oldest entry.
function trim(map: Map<unknown, unknown>) {
  while (map.size > 256) map.delete(map.keys().next().value)
}

export function activityFeed(
  saved: Failures = {},
  save: (failures: Failures) => void = () => {},
  // The seeds that chats had before they got a session. Every open Pod shares them, so read them anew.
  kinship: { recall: () => Kept; remember: (kin: Kept) => void } = {
    recall: () => ({}),
    remember: () => {}
  }
) {
  // Only live events carry the outcome, so keep the time each agent was last seen failing.
  // Keep it by terminal and by session, because Orca can leave out either, and gives an agent a new
  // terminal after a restart. An event names its workspace by a different id than readContext does.
  // A chat whose agent never started has neither. Its failure goes by its workspace and start time.
  const failures = new Map(Object.entries(saved))
  // Failures of a session that has since reported from another terminal, by the one that failed. Either
  // Orca gave the agent a new terminal, or the session is open in two. Only the next list can tell.
  const moved = new Map<string, { terminalId: string; sessionId: string }>()
  // The chats last seen in each workspace.
  const chats = new Map<string, Chat[]>()
  // What the last event told about each pane without a terminal. The list never names a chat's pane.
  const panes = new Map<string, { start: number; sessionId?: string }>()

  function onStatus(event: PluginEvents['agent.status.changed']) {
    const { mainAgent, receivedAt, workspaceListId, terminalId, sessionId } = event
    if (!mainAgent) return
    const at = (start: number) => workspaceListId && workspaceListId + '@' + start
    const start = at(mainAgent.stateStartedAt)
    // Whatever an agent reports replaces its failure, also the one from its last terminal or from
    // before its session.
    const past = [terminalId, sessionId, start]
    for (const [id, failure] of failures)
      if (sessionId && Array.isArray(failure) && failure[1] === sessionId) {
        if (!terminalId) past.push(id)
        else if (id !== terminalId) moved.set(id, { terminalId, sessionId })
      }
    if (terminalId) moved.delete(terminalId)
    else {
      const last = panes.get(event.paneKey)
      if (last) past.push(at(last.start))
      panes.delete(event.paneKey)
      panes.set(event.paneKey, {
        start: mainAgent.stateStartedAt,
        sessionId: sessionId ?? last?.sessionId
      })
      trim(panes)
    }
    const failed = mainAgent.state === 'done' && mainAgent.outcome === 'failure'
    const known = past.filter((id) => id && failures.delete(id))
    if (!known.length && !failed) return
    if (failed) {
      if (terminalId) failures.set(terminalId, sessionId ? [receivedAt, sessionId] : receivedAt)
      if (sessionId) failures.set(sessionId, receivedAt)
      if (!terminalId && !sessionId && start) failures.set(start, receivedAt)
    }
    trim(failures)
    save(Object.fromEntries(failures))
  }

  // A failure stays with a terminal that is still listed beside the one its session reported from.
  function settle(rows: Row[]) {
    for (const [id, { terminalId, sessionId }] of moved) {
      if (!rows.some((row) => row.terminalId === terminalId)) continue
      const same = rows.filter((row) => row.sessionId === sessionId)
      const stays = same.some((row) => row.terminalId === id)
      // Orca can leave out the number of a terminal. This may be the one that failed.
      if (!stays && same.some((row) => !row.terminalId)) continue
      moved.delete(id)
      if (!stays && failures.delete(id)) save(Object.fromEntries(failures))
    }
  }

  // Whether the last run of an agent failed. A later one starts after the failure was received.
  function hasFailed({ terminalId, sessionId, stateStartedAt }: Row, rows: Row[]) {
    const kept = moved.has(terminalId || '') ? undefined : failures.get(terminalId || '')
    const [at, session] = Array.isArray(kept) ? kept : [kept, undefined]
    // Another agent may have taken over the terminal.
    if (at && stateStartedAt <= at && (!session || !sessionId || session === sessionId)) return true
    // With one session in two terminals, only the terminal tells which of them failed.
    const alone = rows.filter((row) => row.sessionId === sessionId).length === 1
    return alone && stateStartedAt <= Number(failures.get(sessionId || '') ?? -1)
  }

  // The chats that failed before they had a session. Orca gives a chat and its event the same start
  // time. When two chats share it, there is no telling which one failed. Forget that failure, or it
  // would fall to whichever chat stays longer.
  function neverStarted(place: string | undefined, rows: Row[]) {
    const finished = rows.filter((row) => !row.terminalId && row.state === 'done')
    return finished.filter(({ stateStartedAt }) => {
      const id = place + '@' + stateStartedAt
      if (!failures.has(id)) return false
      if (finished.filter((row) => row.stateStartedAt === stateStartedAt).length === 1) return true
      failures.delete(id)
      save(Object.fromEntries(failures))
      return false
    })
  }

  // Give each row the seed of its companion. A chat keeps its seed when it gets a session, but only
  // if it is surely the same chat. A new companion is better than somebody else's.
  function recognise(place: string, rows: Row[]) {
    const before = chats.get(place) ?? []
    const kin = new Map(Object.entries(kinship.recall()))
    const order = [...kin.keys()].join()
    const now = rows.map((row) => {
      const own = row.sessionId ? seedOf(row.agent, row.sessionId) : undefined
      // Not just the number, because objects sort those and the oldest has to stay first.
      const name = 'chat:' + own
      const related = kin.get(name)
      if (related !== undefined) {
        kin.delete(name)
        kin.set(name, related)
      }
      const seen = before.find((chat) => own !== undefined && chat.own === own)
      const fits = [...panes].filter(([, { start, sessionId }]) =>
        row.sessionId && sessionId ? sessionId === row.sessionId : start === row.stateStartedAt
      )
      const pane = fits.length === 1 ? fits[0][0] : undefined
      return { row, own, name, pane, seed: seen?.seed ?? related }
    })
    type Now = (typeof now)[number]

    const lost = before.filter((chat) => chat.own === undefined)
    const strangers = now.filter((one) => !one.row.terminalId && one.seed === undefined)
    // The pane tells. Without it, the same start time does.
    const same = (chat: Chat, { row, pane }: Now) =>
      chat.pane && pane
        ? chat.pane === pane
        : chat.agent === row.agent && chat.stateStartedAt === row.stateStartedAt
    const found = strangers.map((one) => {
      const fits = lost.filter((chat) => same(chat, one))
      const rivals = strangers.filter((other) => fits.some((chat) => same(chat, other)))
      // Chats that share their start stay in order while none of them changes.
      const unchanged = rivals.length === fits.length && rivals.every(({ own }) => own === undefined)
      return unchanged || (fits.length === 1 && rivals.length === 1) ? fits[rivals.indexOf(one)] : undefined
    })
    strangers.forEach((one, i) => {
      const chat = found[i]
      one.seed = chat?.seed ?? one.own
      one.pane ??= chat?.pane
      if (chat && one.own !== undefined) kin.set(one.name, chat.seed)
      // Name a new chat by its start, so that it keeps its name when the panel opens again.
      for (let n = 0; one.seed === undefined; n++) {
        const seed = seedOf(one.row.agent, one.row.stateStartedAt, n)
        if (![...before, ...now].some((other) => other.seed === seed)) one.seed = seed
      }
    })
    trim(kin)
    if ([...kin.keys()].join() !== order) kinship.remember(Object.fromEntries(kin))
    chats.set(
      place,
      now
        .filter(({ row }) => !row.terminalId)
        .map(({ row, own, pane, seed }) => ({ ...row, own, pane, seed: seed! }))
    )
    return now.map(({ seed, own }) => seed ?? own)
  }

  // Leave out the agents when they could not be loaded.
  function snapshot(ws: Workspace, agents?: Row[]): Board | null {
    const id = placeOf(ws)
    if (!ws || !id) return null
    const seeds = agents && recognise(id, agents)
    settle(agents ?? [])
    const failedEarly = neverStarted(ws.workspaceId, agents ?? [])
    const keys = new Set<string>()
    return {
      id,
      name: ws.displayName,
      agents: (agents ?? []).map((a, index) => {
        const seed = seeds?.[index]
        let key = a.terminalId ? 'terminal:' + a.terminalId : 'chat:' + seed
        if (keys.has(key)) key += ':' + index
        keys.add(key)
        const failed = a.state === 'done' && (hasFailed(a, agents!) || failedEarly.includes(a))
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
