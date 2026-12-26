import type { CSSProperties } from 'react'
import { useClock } from '../hooks/useClock'
import { atInstant } from '../utils/time'
import { Backdrop } from './Backdrop'
import { Controls } from './Controls'
import { Countdown } from './Countdown'
import { DailyWords } from './DailyWords'
import { Distance } from './Distance'

function Dedication({ together }: { together: boolean }) {
  return (
    <div className="dedication" aria-live="polite">
      <h1>{together ? 'The waiting is over.' : <><span>I</span> love you.</>}
        {!together &&
          <svg className="flourish" width="222" height="154" viewBox="0 0 222 154" aria-hidden="true">
            <path d="M31 85C65 86 227 89 214 142Q211 152 188 155" fill="none" stroke="currentColor" strokeWidth="1" />
            <path d="M46 94C131 41 126 -30 66 57C59 -12 14 43 58 89" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>}
      </h1>
      <p className="label subtitle">{together ? 'Together since' : 'In every language…'}</p>
    </div>
  )
}

function Celebration() {
  return (
    <div className="celebration" aria-hidden="true">
      {Array.from({ length: 24 }, (_, index) =>
        <i key={index} style={{ '--angle': `${index * 15}deg`, animationDelay: `${(index % 5) * .15}s` } as CSSProperties} />)}
    </div>
  )
}

export function Hero() {
  const now = useClock()
  const time = now == null ? undefined : atInstant(now)
  const together = time?.together ?? false
  return (
    <main className={`scene${together ? ' together' : ''}`}>
      <Backdrop />
      <Controls together={together} />
      <div className="composition">
        <div className="content">
          <Dedication together={together} />
          {now === null && <p className="waiting" role="status">Waiting for a connection to sync the time…</p>}
          <Countdown time={time} />
          <Distance key={time ? 'synced' : 'loading'} progress={time?.progress} />
          <DailyWords now={now ?? undefined} together={together} />
          {together && <Celebration />}
        </div>
      </div>
    </main>
  )
}
