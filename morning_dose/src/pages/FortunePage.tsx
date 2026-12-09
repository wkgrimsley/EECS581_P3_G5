import { useState } from 'react'
import type { DailyFortune } from '../api/fortune'

export default function FortunePage({ data }: { data: DailyFortune }) {
  const [revealedDate, setRevealedDate] = useState<string | null>(null)
  const revealed = revealedDate === data.date

  return (
    <div className="fortune">
      <p className="muted small">A little nourishment for your mind</p>
      <svg className={revealed ? 'fortune-egg cracked' : 'fortune-egg'} viewBox="0 0 220 164" aria-hidden="true">
        <g className="fortune-yolk">
          <circle cx="110" cy="94" r="28" fill="#ffc64b" />
          <circle cx="102" cy="85" r="7" fill="#ffe5a0" />
        </g>
        <g fill="#fff1d6" stroke="#bd9465" strokeWidth="2" strokeLinejoin="round">
          <path className="fortune-shell-left" d="M110 12 C83 12 55 62 55 104 C55 135 77 151 110 151 L101 129 117 111 101 92 117 73 101 52 114 32 Z" />
          <path className="fortune-shell-right" d="M110 12 C137 12 165 62 165 104 C165 135 143 151 110 151 L101 129 117 111 101 92 117 73 101 52 114 32 Z" />
          <path className="fortune-shell-whole" d="M110 12 C83 12 55 62 55 104 C55 135 77 151 110 151 C143 151 165 135 165 104 C165 62 137 12 110 12 Z" />
        </g>
      </svg>
      {revealed ? (
        <p className="fortune-message fortune-reveal" role="status">{data.message}</p>
      ) : (
        <>
          <h3 className="fortune-message">Start your morning with a little wisdom.</h3>
          <button className="button" onClick={() => setRevealedDate(data.date)}>
            Crack the egg
          </button>
        </>
      )}
      <p className="muted small">One fortune per day · Just for fun</p>
    </div>
  )
}
