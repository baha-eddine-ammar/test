import { memo } from 'react'

const portrait = import.meta.env.BASE_URL + 'portrait.webp'
const petalOffsets = Array.from({ length: 5 }, () => Math.round(Math.random() * 30))

// The photograph and the flowers on the opposite edge come from the same still.
// The masks follow the image even on narrow screens.
export const Backdrop = memo(function Backdrop() {
  return (
    <div className="backdrop">
      <img className="portrait" src={portrait} alt="Van smiling in warm light, framed by dark red roses" fetchPriority="high" width="1672" height="941" />
      <div className="roses" aria-hidden="true" />
      <div className="light" aria-hidden="true" />
      <div className="petals" aria-hidden="true">
        {petalOffsets.map((offset, i) => <i key={i} style={{ animationDelay: `-${offset}s` }} />)}
      </div>
    </div>
  )
})
