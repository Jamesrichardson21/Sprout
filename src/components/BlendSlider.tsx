// Stretch and say: slide a finger under a word. Slowly, each sound plays on
// its own (c ... a ... t); quicker, they run together (c.a.t); fast, you hear
// the whole word (cat). Buttons do the same for children who can't slide yet.

import { useRef, useState, type PointerEvent } from 'react'
import { SOUND_BY_ID } from '../data/sounds'
import { Pic } from './Pic'
import { playKey, playSegmented, playSound, say, stop, wait } from '../lib/speech'

type Mode = 'slow' | 'quick' | 'word' | null

interface Props {
  sounds: string[]
  /** text of the whole word (or the clip key for alien words) */
  word: string
  alien?: boolean
  /** called once the whole word has been heard */
  onWord?: () => void
}

const FAST_MS = 900
const SLOW_MS = 2200

export function BlendSlider({ sounds, word, alien, onWord }: Props) {
  const graphemes = sounds.map((id) => SOUND_BY_ID[id]?.grapheme ?? id)
  const [lit, setLit] = useState<number[]>([])
  const [thumb, setThumb] = useState(0)
  const [mode, setMode] = useState<Mode>(null)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ start: number; last: number; passed: number } | null>(null)

  const sayWord = async () => {
    if (alien) await playKey(`alien ${word}`, () => playSegmented(sounds, 60))
    else await say(word)
    onWord?.()
  }

  const posToFraction = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect()
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    track.current?.setPointerCapture(e.pointerId)
    stop()
    drag.current = { start: performance.now(), last: 0, passed: -1 }
    setLit([])
    setMode(null)
    move(e)
  }

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const f = posToFraction(e)
    setThumb(f)
    // Which sounds has the finger passed? Each sound's centre sits at (i + 0.5) / n.
    const reached = Math.floor(f * sounds.length + 0.5) - 1
    for (let i = d.passed + 1; i <= Math.min(reached, sounds.length - 1); i++) {
      d.passed = i
      setLit((l) => [...l, i])
      const now = performance.now()
      // Moving fast: skip the separate sounds; the whole word plays at the end.
      if (now - d.last > 260 || i === 0) void playSound(sounds[i])
      d.last = now
    }
    if (f >= 0.97 && d.passed >= sounds.length - 1) void finish()
  }

  const finish = async () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    const ms = performance.now() - d.start
    if (ms < FAST_MS) {
      setMode('word')
      await sayWord()
    } else if (ms < SLOW_MS) {
      setMode('quick')
      await wait(350)
      await sayWord()
    } else {
      setMode('slow')
      await wait(500)
      await say('Now go faster!')
    }
    setThumb(0)
  }

  const up = () => {
    if (drag.current) {
      drag.current = null
      setThumb(0)
    }
  }

  const slowly = async () => {
    setMode('slow')
    setLit([])
    for (let i = 0; i < sounds.length; i++) {
      setLit((l) => [...l, i])
      await playSound(sounds[i])
      await wait(650)
    }
  }
  const quicker = async () => {
    setMode('quick')
    setLit(sounds.map((_, i) => i))
    await playSegmented(sounds, 70)
    await sayWord()
  }
  const whole = async () => {
    setMode('word')
    setLit(sounds.map((_, i) => i))
    await sayWord()
  }

  const shown = mode === 'slow' ? graphemes.join(' … ') : mode === 'quick' ? graphemes.join('·') : mode === 'word' ? graphemes.join('') : ''

  return (
    <div className="blend">
      <div className="blend-letters">
        {graphemes.map((g, i) => (
          <button key={i} className={`blend-g ${lit.includes(i) ? 'blend-lit' : ''}`} onClick={() => void playSound(sounds[i])} aria-label={`Sound ${g}`}>
            {g}
            <span className={g.length > 1 ? 'sound-bar' : 'sound-dot'} />
          </button>
        ))}
      </div>
      <div ref={track} className="blend-track" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="slider" aria-label="Slide to blend the sounds" aria-valuenow={Math.round(thumb * 100)} aria-valuemin={0} aria-valuemax={100}>
        <span className="blend-thumb" style={{ left: `${thumb * 100}%` }}>
          <Pic e="👉" />
        </span>
      </div>
      <div className="blend-said" aria-live="polite">
        {shown}
      </div>
      <div className="blend-btns">
        <button className="blend-btn" onClick={() => void slowly()} aria-label="Say it slowly">
          <Pic e="🐢" /> <span>slowly</span>
        </button>
        <button className="blend-btn" onClick={() => void quicker()} aria-label="Say it quicker">
          <Pic e="🐇" /> <span>quicker</span>
        </button>
        <button className="blend-btn" onClick={() => void whole()} aria-label="Say the whole word">
          <Pic e="🚀" /> <span>word</span>
        </button>
      </div>
    </div>
  )
}
