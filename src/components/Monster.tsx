import type { MonsterLook } from '../lib/profile'

/** The child's own build-a-monster avatar. */
export function Monster({ look, size = 120, mood = 'happy' }: { look: MonsterLook; size?: number; mood?: 'happy' | 'sleepy' | 'cheer' }) {
  const eyeXs = look.eyes === 1 ? [50] : look.eyes === 2 ? [38, 62] : [32, 50, 68]
  const sleepy = mood === 'sleepy'
  return (
    <svg className={`monster ${mood === 'cheer' ? 'monster-cheer' : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {look.horns && (
        <g fill="#fff3c4" stroke="#3a3a3a" strokeWidth="2">
          <path d="M28 30 L22 8 L40 24 Z" />
          <path d="M72 30 L78 8 L60 24 Z" />
        </g>
      )}
      <path d="M14 60 C14 28 30 18 50 18 C70 18 86 28 86 60 L86 88 L74 80 L62 90 L50 80 L38 90 L26 80 L14 88 Z" fill={look.colour} stroke="#3a3a3a" strokeWidth="2.5" />
      {eyeXs.map((x) => (
        <g key={x}>
          <circle cx={x} cy="44" r="9" fill="#fff" stroke="#3a3a3a" strokeWidth="2" />
          {sleepy ? <path d={`M${x - 7} 44 Q${x} 49 ${x + 7} 44`} stroke="#3a3a3a" strokeWidth="2.5" fill="none" /> : <circle cx={x + 1} cy="45" r="4" fill="#3a3a3a" />}
        </g>
      ))}
      {look.mouth === 'smile' && <path d="M36 64 Q50 76 64 64" stroke="#3a3a3a" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {look.mouth === 'grin' && (
        <g>
          <path d="M34 62 Q50 82 66 62 Z" fill="#7a2335" stroke="#3a3a3a" strokeWidth="2.5" />
          <path d="M42 63 L45 69 L48 63 M52 63 L55 69 L58 63" fill="#fff" />
        </g>
      )}
      {look.mouth === 'oh' && <ellipse cx="50" cy="67" rx="7" ry="8" fill="#7a2335" stroke="#3a3a3a" strokeWidth="2.5" />}
    </svg>
  )
}
