import { assert, mockHost, mount, test } from 'orca/testing'
import * as panel from './panel'
import type { Board, Start } from './protocol'

test('groups by status, clears drafts on workspace change and waits for Start', async () => {
  const launches: Start[] = []
  const board: Board = {
    id: 'one', name: 'First', agents: [
      { title: 'Review', state: 'blocked', agent: 'Codex', since: 5 },
      { title: 'Build', state: 'working', agent: 'Claude', since: 8 },
      { title: 'Ship', state: 'done', agent: 'Gemini', since: 9 }
    ]
  }
  const host = mockHost({ requests: {
    'pod.board': () => board,
    'pod.start': input => { launches.push(input); return { started: true } }
  } })
  const view = await mount(panel, { host })
  for (const text of ['Needs attention', 'Working', 'Completed']) assert.ok(view.find({ text }))
  await view.press({ text: 'New agent' })
  await view.type({ label: 'Task (optional)' }, 'First task')
  board.id = 'two'
  await view.post('pod.changed', { workspace: true })
  assert.equal(view.find({ text: 'Start' }) == null, true)
  await view.press({ text: 'New agent' })
  await view.select({ label: 'Agent' }, 'gemini')
  await view.type({ label: 'Task (optional)' }, 'Check')
  assert.deepEqual(launches, [])
  await view.press({ text: 'Start' })
  assert.deepEqual(launches, [{ id: 'two', agent: 'gemini', prompt: 'Check' }])
  assert.deepEqual(view.errors, [])
  assert.deepEqual(view.refusals, [])
  await view.unmount()
})

test('only opens history on demand and passes the selected session to Resume', async () => {
  let reads = 0
  const resumes: unknown[] = []
  const host = mockHost({ requests: {
    'pod.board': () => ({ id: 'one', name: 'First', agents: [] }),
    'pod.history': () => {
      reads++
      return [{ agent: 'codex', sessionId: 'old', title: 'Refine sidebar', running: false, updatedAt: 10 }]
    },
    'pod.resume': input => { resumes.push(input); return { started: false } }
  } })
  const view = await mount(panel, { host })
  assert.equal(reads, 0)
  await view.press({ text: 'Recent' })
  assert.equal(reads, 1)
  assert.ok(view.find({ text: 'Refine sidebar' }))
  assert.deepEqual(resumes, [])
  await view.press({ text: 'Resume' })
  assert.deepEqual(resumes, [{ id: 'one', agent: 'codex', sessionId: 'old' }])
  assert.ok(view.find({ text: 'Session already running.' }))
  assert.deepEqual(view.errors, [])
  await view.unmount()
})
