import { assert, test } from 'orca/testing'
import { strings } from './strings'

const second = 1000
const minute = 60 * second
const hour = 60 * minute
const day = 24 * hour

test('the panel follows the language of Orca, whatever the region', () => {
  assert.equal(strings('en-GB').attention, 'Needs attention')
  assert.equal(strings('ko').waiting, '응답 대기')
  assert.equal(strings('ja-JP').blocked, '確認待ち')
  assert.equal(strings('zh-CN').attention, '需要处理')
  assert.equal(strings('es-419').working, 'En curso')
  assert.equal(strings('pt-BR').failed, 'Falha')
})

test('languages without a translation read English, also in their times', () => {
  // The Chinese table is Simplified, which Traditional readers should not get by surprise.
  for (const locale of ['fr', 'zh-Hant', 'zh-TW', 'plugin']) {
    const text = strings(locale)
    assert.equal(text.lang, 'en')
    assert.equal(text.working, 'Working')
    assert.equal(text.elapsed(5 * minute), '5m')
  }
})

test('no language repeats a word for two different states', () => {
  for (const locale of ['en', 'ko', 'ja', 'zh', 'es', 'pt']) {
    const { attention, working, done, waiting, blocked, failed } = strings(locale)
    assert.equal(new Set([attention, working, done, waiting, blocked, failed]).size, 6, locale)
  }
})

test('a time ticks only in its first minute, then shows at most two units', () => {
  const { elapsed } = strings('en')
  assert.equal(elapsed(-10), '0s')
  assert.equal(elapsed(59 * second), '59s')
  assert.equal(elapsed(minute + second), '1m')
  assert.equal(elapsed(12 * minute + 34 * second), '12m')
  assert.equal(elapsed(hour), '1h')
  assert.equal(elapsed(2 * hour + 5 * minute), '2h 5m')
  assert.equal(elapsed(3 * day + 4 * hour + 9 * minute), '3d 4h')
})

test('times use the words and the order of each language', () => {
  assert.equal(strings('ko').elapsed(2 * hour + 5 * minute), '2시간 5분')
  // Working and completed rows share a list, so elapsed() and ago() space a number and its unit alike.
  assert.equal(strings('ja').elapsed(2 * hour + 5 * minute), '2時間5分')
  assert.equal(strings('zh').elapsed(2 * hour + 5 * minute), '2小时5分钟')
  assert.equal(strings('es').elapsed(12 * minute), '12 min')
  const twelve = { en: '12m ago', ko: '12분 전', ja: '12分前', zh: '12分钟前', es: 'hace 12 min' }
  for (const [locale, words] of Object.entries(twelve))
    assert.equal(strings(locale).ago(12 * minute), words)
  assert.equal(strings('en').ago(0), '0s ago')
  assert.equal(strings('en').ago(2 * hour + 5 * minute), '2h ago')
})
