import { Heart } from 'lucide-react'
import { wordsFor } from '../data/languages'

function Phrase({ text, code, language, meaning }: {
  text: string; code: string; language: string; meaning: string
}) {
  const letters = Array.from(text).length
  const style = letters > 19 ? 'long' : letters > 13 ? 'medium' : ''
  return (
    <div className="phrase" title={meaning}>
      <p lang={code} dir="auto" className={style}>{text}</p>
      <span>({language})</span>
    </div>
  )
}

export function DailyWords({ now, together }: { now?: number; together: boolean }) {
  const entry = now === undefined ? undefined : wordsFor(now)
  return (
    <>
      <section className="words" aria-labelledby="daily-title">
        <h2 className="label" id="daily-title">Today’s words</h2>
        <div className="translations" aria-live="polite" aria-atomic="true" key={entry?.[0]}>
          {entry && <>
            <Phrase code={entry[0]} language={entry[1]} text={entry[2]} meaning="I love you." />
            <Phrase code={entry[0]} language={entry[1]} text={entry[3]} meaning="You are beautiful." />
          </>}
        </div>
      </section>
      <footer className="signature">
        <div className="ornament" aria-hidden="true"><Heart strokeWidth={1.2} /></div>
        <p className="label">{together ? 'Van & B · Together at last.' : 'A new language, every day. The same feeling.'}</p>
      </footer>
    </>
  )
}
