import { Heart } from 'lucide-react'
import type { CSSProperties } from 'react'
import { formatProgress } from '../utils/time'

export function Distance({ progress }: { progress?: number }) {
  const value = progress ?? 0
  const label = progress === undefined ? '–' : formatProgress(value)
  return (
    <div className="journey" style={{ '--progress': value } as CSSProperties}>
      <div className="distance" aria-hidden="true">
        <span className="name van">VAN</span>
        <span className="beacon"><Heart strokeWidth={2.1} /></span>
        <span className="name baha">B</span>
      </div>
      <div className="progress" role="progressbar" aria-label="Waiting period completed"
        aria-valuenow={progress === undefined ? undefined : Number(label.slice(0, -1))}>
        <div className="track"><div className="fill" /></div>
        <span>{label}</span>
      </div>
    </div>
  )
}
