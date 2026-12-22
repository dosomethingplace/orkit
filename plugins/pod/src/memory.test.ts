import { assert, test } from 'orca/testing'
import { recall, remember } from './memory'

function use(storage: unknown) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
}
const stored = new Map<string, string>()
const working = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value)
}

test('a value comes back after the panel is reopened, and null forgets it', () => {
  use(working)
  assert.equal(recall('paused', false), false)
  remember('paused', true)
  assert.equal(recall('paused', false), true)
  remember('paused', null)
  assert.equal(recall('paused', false), false)
})

test('blocked or damaged storage falls back instead of stopping the panel', () => {
  stored.set('failures', '{"t1":')
  use(working)
  assert.deepEqual(recall('failures', {}), {})
  const blocked = () => {
    throw new Error('blocked')
  }
  use({ getItem: blocked, setItem: blocked })
  remember('failures', { t1: 1 })
  assert.deepEqual(recall('failures', {}), {})
})
