// HTTP Date has whole-second precision. Each fresh response bounds the offset
// between the host's UTC clock and performance.now(), including network latency.
type Bounds = { lower: number; upper: number }

export function sampleBounds(date: string | null, sent: number, received: number, previous?: Bounds): Bounds {
  const second = Date.parse(date ?? '')
  if (!Number.isFinite(second)) throw new Error('Missing server time')
  const lower = second - received
  const upper = second + 1000 - sent
  if (!previous || lower > previous.upper || upper < previous.lower) return { lower, upper }
  return { lower: Math.max(lower, previous.lower), upper: Math.min(upper, previous.upper) }
}

export function startClock(onTick: (time: number) => void, onUnavailable: () => void) {
  let offset: number | undefined
  let lastTick = 0
  let tickTimer: number
  let syncTimer: number
  let active: AbortController | undefined

  function tick() {
    if (offset === undefined) return
    clearTimeout(tickTimer)
    const now = performance.now() + offset
    // A refined sample can move the estimated boundary back slightly.
    // Never replay a displayed second or the reunion animation.
    if (now > lastTick) {
      lastTick = now
      onTick(now)
    }
    tickTimer = window.setTimeout(tick, Math.ceil(1000 - now % 1000))
  }

  async function synchronize(previous?: Bounds, probes = 1) {
    clearTimeout(syncTimer)
    active?.abort()
    const controller = new AbortController()
    active = controller
    let bounds: Bounds
    try {
      const url = import.meta.env.BASE_URL + 'heart.svg?time=' + Math.random().toString(36).slice(2)
      const sent = performance.now()
      const timeout = setTimeout(() => controller.abort(), 6000)
      let response: Response
      try {
        response = await fetch(url, { method: 'HEAD', cache: 'no-store', signal: controller.signal })
      } finally {
        clearTimeout(timeout)
      }
      if (controller !== active) return
      if (!response.ok) throw new Error('Time request failed')
      // GitHub Pages stamps Date at its edge on both HIT and MISS responses.
      // Age describes the cached SVG, not the age of this response's Date.
      bounds = sampleBounds(response.headers.get('Date'), sent, performance.now(), previous)
      offset = (bounds.lower + bounds.upper) / 2
      tick()
    } catch {
      if (controller !== active) return
      if (offset === undefined) onUnavailable()
      syncTimer = window.setTimeout(restart, 5000)
      return
    }
    // Probe near a predicted second boundary to narrow the initial uncertainty.
    if (bounds.upper - bounds.lower > 200 && probes < 4) {
      const wait = 1000 - ((performance.now() + offset) % 1000)
      syncTimer = window.setTimeout(() => void synchronize(bounds, probes + 1), wait)
    } else {
      syncTimer = window.setTimeout(restart, 300_000)
    }
  }

  function restart() {
    void synchronize()
  }
  function resume() {
    if (document.visibilityState === 'visible') restart()
  }
  function restore(event: PageTransitionEvent) {
    if (event.persisted) resume()
  }
  restart()
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('online', restart)
  window.addEventListener('pageshow', restore)
  return () => {
    clearTimeout(tickTimer)
    clearTimeout(syncTimer)
    active?.abort()
    active = undefined
    document.removeEventListener('visibilitychange', resume)
    window.removeEventListener('online', restart)
    window.removeEventListener('pageshow', restore)
  }
}
