import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reunion } from '../src/config.ts'
import { messages, wordsFor } from '../src/data/languages.ts'
import { atInstant, berlinDay, formatProgress } from '../src/utils/time.ts'
import { sampleBounds } from '../src/utils/serverTime.ts'

const { start, meeting } = reunion
const day = 86_400_000

test('both instants are the requested German civil times', () => {
  const local = new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short', timeStyle: 'medium', timeZone: reunion.zone,
  })
  assert.equal(reunion.zone, 'Europe/Berlin')
  assert.equal(local.format(start), '2026-12-25 16:45:00')
  assert.equal(local.format(meeting), '2027-03-13 20:20:00')
})

test('start and a fresh visit reproduce the correct remaining duration', () => {
  assert.deepEqual(atInstant(start), { together: false, progress: 0, days: 78, hours: 3, minutes: 35, seconds: 0 })
  const later = start + 14 * day + 7_506_000
  const { days, hours, minutes, seconds } = atInstant(later)
  assert.deepEqual([days, hours, minutes, seconds], [64, 1, 29, 54])
  assert.deepEqual(atInstant(later), atInstant(Date.parse(new Date(later).toISOString())))
})

test('the last fraction of a second never reports an early reunion', () => {
  assert.equal(atInstant(meeting - 1).seconds, 1)
  assert.equal(atInstant(meeting - 1).together, false)
  assert.equal(formatProgress(atInstant(meeting - 1).progress), '99.99%')
  assert.deepEqual(atInstant(meeting), { together: true, progress: 1, days: 0, hours: 0, minutes: 0, seconds: 0 })
})

test('the live elapsed counter never goes negative', () => {
  assert.equal(atInstant(meeting + 999).seconds, 0)
  assert.deepEqual(atInstant(meeting + 12 * day + 3_723_999), {
    together: true, progress: 1, days: 12, hours: 1, minutes: 2, seconds: 3,
  })
})

test('progress is linear, fractional and clamped', () => {
  for (const fraction of [-1, 0, .125, .5, .75, 1, 4]) {
    const { progress } = atInstant(start + (meeting - start) * fraction)
    assert.equal(progress, Math.max(0, Math.min(1, fraction)))
  }
  assert.equal(formatProgress(.5), '50.00%')
  assert.equal(formatProgress(1), '100.00%')
})

test('both messages switch together at Berlin midnight and repeat deterministically', () => {
  const midnight = Date.parse('2026-12-25T23:00:00Z')
  assert.deepEqual(wordsFor(midnight - 1), ['fr', 'French', 'Je t’aime.', 'Tu es magnifique.'])
  assert.deepEqual(wordsFor(midnight), ['it', 'Italian', 'Ti amo.', 'Sei bellissima.'])
  assert.deepEqual(wordsFor(midnight), wordsFor(midnight + day - 1))
  assert.deepEqual(wordsFor(midnight + day), ['ar', 'Arabic', 'أحبكِ.', 'أنتِ جميلة.'])
  assert.deepEqual(wordsFor(meeting), ['de', 'German', 'Ich liebe dich.', 'Du bist wunderschön.'])
  assert.deepEqual(wordsFor(start), wordsFor(start + messages.length * day))
  assert.deepEqual(wordsFor(start - day), messages.at(-1))
})

test('calendar days remain correct across both daylight saving changes', () => {
  for (const [midnight, duration] of [['2027-03-27T23:00Z', 23], ['2027-10-30T22:00Z', 25]] as const) {
    const t = Date.parse(midnight)
    assert.equal(berlinDay(t - 1) + 1, berlinDay(t))
    assert.equal(berlinDay(t + duration * 3_600_000 - 1), berlinDay(t))
    assert.equal(berlinDay(t + duration * 3_600_000), berlinDay(t) + 1)
  }
})

test('one unique language and two nonempty phrases per reunion date', () => {
  assert.equal(messages.length, berlinDay(meeting) - berlinDay(start) + 1)
  assert.equal(new Set(messages.map(row => row[0])).size, messages.length)
  assert.equal(new Set(messages.map(row => row[1])).size, messages.length)
  for (const [i, row] of messages.entries()) {
    assert.ok(row.every(field => field.trim() === field && field.length && !field.includes('�')))
    assert.equal(row[0], Intl.getCanonicalLocales(row[0])[0])
    assert.deepEqual(wordsFor(start + i * day), row)
  }
})

test('network clock accounts for latency, rejects missing dates and narrows the estimate', () => {
  const first = sampleBounds(new Date(start).toUTCString(), 20, 80)
  assert.deepEqual(first, { lower: start - 80, upper: start + 980 })
  const refined = sampleBounds(new Date(start + 1_000).toUTCString(), 940, 960, first)
  assert.deepEqual(refined, { lower: start + 40, upper: start + 980 })
  assert.throws(() => sampleBounds(null, 0, 10))
  assert.throws(() => sampleBounds('not-a-date', 0, 10))
})
