import { useEffect, useState } from 'react'
import { startClock } from '../utils/serverTime'

export function useClock() {
  const [time, setTime] = useState<number | null>()
  useEffect(() => startClock(setTime, () => setTime(null)), [])
  return time
}
