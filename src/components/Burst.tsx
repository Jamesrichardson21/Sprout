/** A small celebratory burst of stars (hidden when reduced motion is on). */
export function Burst() {
  return (
    <span className="burst" aria-hidden="true">
      {['⭐', '✨', '🌟', '✨', '⭐', '🌟'].map((s, i) => (
        <span key={i} className="burst-bit" style={{ ['--a' as string]: `${i * 60}deg` }}>
          {s}
        </span>
      ))}
    </span>
  )
}
