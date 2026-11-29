import { Pic } from './Pic'
import type { ReactNode } from 'react'

interface Props {
  title: string
  emoji: string
  onExit: () => void
  onReplay?: () => void
  round?: number
  rounds?: number
  children: ReactNode
  className?: string
}

/** Shared game chrome: home button, replay ear and progress dots in fixed places. */
export function GameFrame({ title, emoji, onExit, onReplay, round, rounds, children, className }: Props) {
  return (
    <div className={`game ${className ?? ''}`}>
      <header className="game-bar">
        <button className="icon-btn" onClick={onExit} aria-label="Home">
          🏠
        </button>
        <div className="game-title" aria-live="polite">
          <Pic e={emoji} /> {title}
        </div>
        {rounds ? (
          <div className="dots" aria-label={`Round ${Math.min((round ?? 0) + 1, rounds)} of ${rounds}`}>
            {Array.from({ length: rounds }, (_, i) => (
              <span key={i} className={`dot ${i < (round ?? 0) ? 'dot-done' : i === round ? 'dot-now' : ''}`} />
            ))}
          </div>
        ) : (
          <div />
        )}
        {onReplay ? (
          <button className="icon-btn ear" onClick={onReplay} aria-label="Say it again">
            👂
          </button>
        ) : (
          <div className="icon-btn-spacer" />
        )}
      </header>
      <main className="game-body">{children}</main>
    </div>
  )
}
