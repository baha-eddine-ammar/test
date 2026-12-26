import { reunion } from '../config.ts'

const dayMs = 86_400_000
const berlinCalendar = new Intl.DateTimeFormat('en-GB', {
  timeZone: reunion.zone, year: 'numeric', month: 'numeric', day: 'numeric',
})

// Convert the civil date to a day index, so 23- and 25-hour days each count once.
export function berlinDay(timestamp: number) {
  const parts = berlinCalendar.formatToParts(timestamp)
  const value = (name: string) => Number(parts.find(part => part.type === name)?.value)
  return Date.UTC(value('year'), value('month') - 1, value('day')) / dayMs
}

export function atInstant(now: number) {
  const { start, meeting } = reunion
  const together = now >= meeting
  const progress = Math.max(0, Math.min(1, (now - start) / (meeting - start)))
  // The last partial second is still a second of waiting.
  const seconds = together ? Math.floor((now - meeting) / 1000) : Math.ceil((meeting - now) / 1000)
  return {
    together,
    progress,
    days: Math.floor(seconds / 86_400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  }
}

export type Instant = ReturnType<typeof atInstant>

export function formatProgress(progress: number) {
  // Reserve 100% for the actual reunion.
  return (Math.floor(progress * 10_000) / 100).toFixed(2) + '%'
}
