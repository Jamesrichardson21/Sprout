// Cartoon feelings faces, drawn in code so they look the same everywhere.

export type Feeling = 'happy' | 'sad' | 'cross' | 'scared' | 'surprised' | 'tired'

const SKIN: Record<Feeling, string> = { happy: '#ffd25e', sad: '#a9cdf5', cross: '#f7966b', scared: '#c9e6c4', surprised: '#ffd25e', tired: '#d9c8f0' }
const ink = { stroke: '#3a3a3a', strokeWidth: 3.5, strokeLinecap: 'round' as const, fill: 'none' }

export function Face({ feeling }: { feeling: Feeling }) {
  const eyesOpen = (r = 5) => (
    <g fill="#3a3a3a">
      <circle cx="36" cy="44" r={r} />
      <circle cx="64" cy="44" r={r} />
      <circle cx="37.5" cy="42.5" r={r / 3} fill="#fff" />
      <circle cx="65.5" cy="42.5" r={r / 3} fill="#fff" />
    </g>
  )
  return (
    <svg className="face-svg" viewBox="0 0 100 100" role="img" aria-label={feeling}>
      <circle cx="50" cy="52" r="42" fill={SKIN[feeling]} stroke="#3a3a3a" strokeWidth="3" />
      {feeling === 'happy' && (
        <g>
          {eyesOpen()}
          <circle cx="26" cy="60" r="6" fill="#f59a9a" opacity="0.6" />
          <circle cx="74" cy="60" r="6" fill="#f59a9a" opacity="0.6" />
          <path d="M30 62 Q50 84 70 62" {...ink} />
        </g>
      )}
      {feeling === 'sad' && (
        <g>
          {eyesOpen(4.5)}
          <path d="M26 34 L42 30 M58 30 L74 34" {...ink} />
          <path d="M34 76 Q50 62 66 76" {...ink} />
          <path d="M64 52 q-4 8 0 11 q4 -3 0 -11z" fill="#4aa3df" />
        </g>
      )}
      {feeling === 'cross' && (
        <g>
          {eyesOpen(4.5)}
          <path d="M26 30 L44 38 M56 38 L74 30" {...ink} strokeWidth="4.5" />
          <path d="M36 72 Q50 64 64 72" {...ink} />
        </g>
      )}
      {feeling === 'scared' && (
        <g>
          <circle cx="36" cy="44" r="8" fill="#fff" stroke="#3a3a3a" strokeWidth="2.5" />
          <circle cx="64" cy="44" r="8" fill="#fff" stroke="#3a3a3a" strokeWidth="2.5" />
          <circle cx="36" cy="45" r="3" fill="#3a3a3a" />
          <circle cx="64" cy="45" r="3" fill="#3a3a3a" />
          <path d="M28 28 Q36 22 44 28 M56 28 Q64 22 72 28" {...ink} />
          <path d="M36 72 q4 -5 7 0 q4 5 7 0 q4 -5 7 0 q3 5 7 0" {...ink} strokeWidth="3" />
        </g>
      )}
      {feeling === 'surprised' && (
        <g>
          {eyesOpen(6)}
          <path d="M28 26 Q36 18 44 26 M56 26 Q64 18 72 26" {...ink} />
          <ellipse cx="50" cy="71" rx="8" ry="10" fill="#7a2335" stroke="#3a3a3a" strokeWidth="3" />
        </g>
      )}
      {feeling === 'tired' && (
        <g>
          <path d="M28 46 Q36 52 44 46 M56 46 Q64 52 72 46" {...ink} />
          <ellipse cx="50" cy="70" rx="7" ry="9" fill="#7a2335" stroke="#3a3a3a" strokeWidth="3" />
          <text x="74" y="26" fontSize="16" fontWeight="700" fill="#3a3a3a">z</text>
          <text x="84" y="16" fontSize="12" fontWeight="700" fill="#3a3a3a">z</text>
        </g>
      )}
    </svg>
  )
}

/** A bus-stop sign, drawn in code. */
export function BusStop() {
  return (
    <svg className="pic-img" viewBox="0 0 100 100" role="img" aria-label="bus stop">
      <rect x="47" y="34" width="6" height="60" rx="2" fill="#7a7a7a" />
      <rect x="36" y="92" width="28" height="5" rx="2" fill="#5a5a5a" />
      <circle cx="50" cy="28" r="24" fill="#e63946" stroke="#3a3a3a" strokeWidth="3" />
      <rect x="28" y="20" width="44" height="16" rx="3" fill="#fff" />
      <text x="50" y="33" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1d3557" fontFamily="sans-serif">BUS</text>
    </svg>
  )
}

/** A chunky direction arrow for Bus Directions (drawn, so all four match). */
export function Arrow({ dir }: { dir: 'up' | 'down' | 'left' | 'right' }) {
  const turn = { up: 0, right: 90, down: 180, left: 270 }[dir]
  return (
    <svg className="arrow-svg" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="6" y="6" width="88" height="88" rx="22" fill="#4aa3df" />
      <path d="M50 18 L80 50 H61 V82 H39 V50 H20 Z" fill="#fff" stroke="#2f7fc1" strokeWidth="3" strokeLinejoin="round" transform={`rotate(${turn} 50 50)`} />
    </svg>
  )
}
