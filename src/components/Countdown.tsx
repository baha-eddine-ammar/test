import type { Instant } from '../utils/time'

function Digits({ amount }: { amount: string }) {
  return Array.from(amount, (digit, index) => (
    <span className="place" key={index}><span key={digit}>{digit}</span></span>
  ))
}

function Orbit() {
  return (
    <svg className="orbit" viewBox="0 0 460 160" aria-hidden="true">
      <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2=".6">
          <stop stopColor="#975d41" stopOpacity=".12" />
          <stop offset=".44" stopColor="#b97248" stopOpacity=".6" />
          <stop offset=".88" stopColor="#efae7d" />
          <stop offset="1" stopColor="#ffcc9b" stopOpacity=".58" />
        </linearGradient>
      </defs>
      <g transform="rotate(-12 230 80)">
        <ellipse cx="230" cy="80" rx="220" ry="46" fill="none" stroke="url(#gold)" />
        <path className="satellite" transform="translate(405 108) rotate(2) scale(.96)" d="M0 10C-4 6-11 1-11-4A6 6 0 0 1 0-7 6 6 0 0 1 11-4C11 1 4 6 0 10Z" />
      </g>
    </svg>
  )
}

export function Countdown({ time }: { time?: Instant }) {
  const days = time?.days.toString() ?? '–'
  return (
    <div className="countdown" role="timer" aria-label={time?.together ? 'Time together' : 'Time until our reunion'}>
      <div className="days">
        <div className="digits" data-length={days.length}><Digits amount={days} /></div>
        <Orbit />
        <p className="label">{time?.days === 1 ? 'Day' : 'Days'}</p>
      </div>
      <div className="units">
        {(['hours', 'minutes', 'seconds'] as const).map(unit => (
          <div className="unit" key={unit}>
            <div className="digits"><Digits amount={time ? String(time[unit]).padStart(2, '0') : '––'} /></div>
            <p className="label">{unit}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
