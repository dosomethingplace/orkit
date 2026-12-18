import {
  atom, Badge, Box, Button, EmptyState, IconButton, plugin, read, RelativeTime,
  Row, Select, Separator, set, Stack, Text, Textarea, type PanelContext
} from 'orca'
import type { Agent, Board, Session } from './protocol'

const board = atom<Board | null>(null)
const loading = atom(true)
const error = atom('')
const notice = atom('')
const mode = atom<'new' | 'recent' | 'list'>('list')
const recent = atom<Session[] | null>(null)
const busy = atom(false)
const agent = atom<Agent>('codex')
const prompt = atom('')
const choices = [
  { label: 'Codex', value: 'codex' },
  { label: 'Claude Code', value: 'claude' },
  { label: 'Gemini', value: 'gemini' }
]
const groups = [
  { label: 'Needs attention', states: ['blocked', 'waiting'], tone: 'warning' },
  { label: 'Working', states: ['working'], tone: 'accent' },
  { label: 'Completed', states: ['done'], tone: 'success' }
] as const

let revision = 0
let historyRevision = 0

function close() {
  historyRevision++
  set(mode, 'list')
  set(recent, null)
  set(prompt, '')
  set(notice, '')
}

async function refresh() {
  const request = ++revision
  try {
    const next = await plugin.request('pod.board')
    if (request !== revision) return
    if (next?.id !== read(board)?.id) close()
    set(board, next)
    set(error, '')
  } catch {
    if (request !== revision) return
    close()
    set(board, null)
    set(error, 'Unable to load agents. Check Pod permissions and refresh.')
  } finally {
    if (request === revision) set(loading, false)
  }
}

export function setup(ctx: PanelContext) {
  ctx.subscriptions.push(plugin.on('pod.changed', refresh))
  void refresh()
}

async function showRecent(id: string) {
  close()
  set(mode, 'recent')
  const request = ++historyRevision
  try {
    const sessions = await plugin.request('pod.history', { id })
    if (request === historyRevision) set(recent, sessions)
  } catch {
    if (request !== historyRevision) return
    close()
    set(notice, 'Could not read recent sessions. Check history access.')
  }
}

async function start(id: string, session?: Session) {
  if (read(busy)) return
  set(busy, true)
  set(notice, '')
  try {
    const result = session
      ? await plugin.request('pod.resume', { id, agent: session.agent, sessionId: session.sessionId })
      : await plugin.request('pod.start', { id, agent: read(agent), prompt: read(prompt) })
    if (read(board)?.id === id) {
      close()
      set(notice, result.started ? 'Started in a background terminal.' : 'Session already running.')
    }
  } catch {
    if (read(board)?.id === id) set(notice, 'Could not confirm start. Check your terminals before retrying.')
  } finally {
    set(busy, false)
    await refresh()
  }
}

export default function Panel() {
  const current = read(board)
  const id = current?.id || ''
  const locked = read(busy)
  const sessions = read(recent)
  return (
    <Stack gap="md">
      <Row align="center">
        <Box grow minWidth={0}><Text truncate weight="semibold">{current?.name || 'Pod'}</Text></Box>
        <IconButton icon="refresh" label="Refresh" variant="ghost" onPress={refresh} />
      </Row>
      {read(error) ? <Text tone="danger">{read(error)}</Text> : !current ?
        <Text muted>{read(loading) ? 'Loading agents…' : 'Open a workspace to see its agents.'}</Text> :
        <Stack gap="lg">
          {id && read(mode) === 'list' ? (
            <Row wrap>
              <Button icon="add" size="sm" disabled={locked} onPress={() => { close(); set(mode, 'new') }}>New agent</Button>
              <Button variant="outline" size="sm" disabled={locked} onPress={() => showRecent(id)}>Recent</Button>
            </Row>
          ) : null}
          {read(mode) === 'new' ? (
            <Stack gap="sm">
              <Select label="Agent" value={read(agent)} options={choices} disabled={locked} onChange={v => set(agent, v as Agent)} />
              <Textarea label="Task (optional)" rows={3} maxLength={4000} value={read(prompt)} disabled={locked} onChange={v => set(prompt, v)} />
              <Row>
                <Button disabled={locked} icon="play" onPress={() => start(id)}>Start</Button>
                <Button disabled={locked} variant="ghost" onPress={close}>Cancel</Button>
              </Row>
            </Stack>
          ) : null}
          {read(mode) === 'recent' ? (
            <Stack gap="md">
              <Row justify="between" align="center">
                <Text weight="semibold">Recent sessions</Text>
                <IconButton icon="close" label="Close" variant="ghost" disabled={locked} onPress={close} />
              </Row>
              {!sessions ? <Text muted>Loading sessions…</Text> : !sessions.length ?
                <Text muted>No recent Codex, Claude or Gemini sessions.</Text> :
                sessions.map(s => (
                  <Stack key={s.agent + s.sessionId} gap="xs">
                    <Text truncate>{s.title}</Text>
                    <Row align="center" justify="between">
                      <Text muted size="xs">{s.agent}</Text>
                      <RelativeTime at={s.updatedAt} format="short" />
                      <Button size="sm" variant="outline" disabled={locked || s.running} onPress={() => start(id, s)}>{s.running ? 'Running' : 'Resume'}</Button>
                    </Row>
                  </Stack>
                ))}
              <Separator />
            </Stack>
          ) : null}
          {read(notice) ? <Text>{read(notice)}</Text> : null}
          {!current.agents.length && read(mode) === 'list' ? <EmptyState icon="bot" title="No agents here yet" /> : null}
          {groups.map(group => {
            const items = current.agents.filter(a => group.states.some(state => state === a.state))
            if (!items.length) return null
            return (
              <Stack key={group.label} gap="sm">
                <Row align="center" justify="between">
                  <Text tone={group.tone} weight="semibold">{group.label}</Text>
                  <Badge tone={group.tone}>{items.length}</Badge>
                </Row>
                {items.map((a, i) => (
                  <Box key={String(i)} gap="xs">
                    <Text weight="medium">{a.title}</Text>
                    <Row justify="between" align="center">
                      <Text muted size="xs">{a.agent}</Text>
                      {a.since > 0 ? <RelativeTime at={a.since} format={a.state === 'done' ? 'short' : 'duration'} /> : null}
                    </Row>
                  </Box>
                ))}
                <Separator />
              </Stack>
            )
          })}
        </Stack>}
    </Stack>
  )
}
