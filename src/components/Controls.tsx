import { CalendarDays, Heart, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { reunion } from '../config'

const date = new Intl.DateTimeFormat('en-GB', {
  timeZone: reunion.zone, day: 'numeric', month: 'long', year: 'numeric',
}).format(reunion.meeting)
const hour = new Intl.DateTimeFormat('en-GB', {
  timeZone: reunion.zone, hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
}).format(reunion.meeting)
const instant = new Date(reunion.meeting).toISOString()
const stamp = instant.replace(/[-:]/g, '').replace('.000', '')
const calendar = 'data:text/calendar;charset=utf-8,' + encodeURIComponent([
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//In Every Language//EN',
  'BEGIN:VEVENT', 'UID:' + stamp + '@in-every-language', 'DTSTAMP:' + stamp,
  'DTSTART:' + stamp, 'SUMMARY:Our reunion', 'END:VEVENT', 'END:VCALENDAR', '',
].join('\r\n'))

function Sound() {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.45)
  const [error, setError] = useState(false)

  async function toggle() {
    const track = audio.current!
    setError(false)
    if (!track.paused) {
      track.pause()
      return
    }
    track.volume = volume
    try {
      await track.play()
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) setError(true)
    }
  }

  return (
    <div className="sound">
      <audio ref={audio} preload="none" loop src={import.meta.env.BASE_URL + 'ambient.mp3'}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="icon wave" aria-label="Ambient music" aria-pressed={playing}
        title={playing ? 'Pause music' : 'Play music'} onClick={toggle}>
        <span /><span /><span /><span /><span />
      </button>
      {playing && <div className="volume">
        <input type="range" min="0" max="1" step="0.01" aria-label="Music volume" value={volume}
          onChange={event => {
            audio.current!.volume = event.target.valueAsNumber
            setVolume(event.target.valueAsNumber)
          }} />
      </div>}
      {error && <p className="sound-error" role="status">Music unavailable. Tap to retry.</p>}
    </div>
  )
}

export function Controls({ together }: { together: boolean }) {
  const note = useRef<HTMLDialogElement>(null)
  const dateLink = (
    <a className="date-link" href={calendar} download="reunion.ics" title="Save the date to your calendar"
      aria-label={`Save our reunion to your calendar, ${date} at ${hour}`}>
      <span><CalendarDays size={19} strokeWidth={1.35} /></span>
      <time dateTime={instant}>{date} <b>·</b> {hour}</time>
    </a>
  )
  return (
    <>
      <header className="top">
        <span className="monogram">Van</span>
        <div className="controls">
          <button type="button" className="icon" aria-label="Open a note for Van" aria-haspopup="dialog"
            title="A note for Van" onClick={() => note.current?.showModal()}>
            <Heart strokeWidth={1.35} />
          </button>
          <Sound />
        </div>
      </header>
      <div className="date">{dateLink}</div>
      <dialog ref={note} aria-labelledby="note-title"
        onClick={event => { if (event.target === event.currentTarget) note.current?.close() }}>
        <article>
          <button className="icon close" type="button" aria-label="Close note" onClick={() => note.current?.close()}>
            <X strokeWidth={1.3} />
          </button>
          <h2 id="note-title">Van,</h2>
          <p>{together
            ? 'All those days, all those ways to say I love you. And now I get to say it with you here beside me.'
            : 'I could learn to say “I love you” in every language, and I’d still be counting the seconds until I can say it with my arms around you.'}</p>
          <p className="signed">Yours, B</p>
          {dateLink}
        </article>
      </dialog>
    </>
  )
}
