import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { GameFrame } from './GameFrame'
import { Burst } from './Burst'
import { useStore } from '../lib/store'
import { playSfx, say, wait } from '../lib/speech'
import { pick, TRY_AGAIN } from '../lib/random'
import { cheer } from '../lib/cheer'

export interface ChoiceOption {
  id: string
  label: string
  view: ReactNode
  /** Optional "hear it" button on the option (for sound choices). */
  preview?: () => void
}

export interface ChoiceRound {
  skill: string
  answer: string
  options: ChoiceOption[]
  prompt: () => Promise<void>
  promptView: ReactNode
  /** Always runs after a right answer (animations, state), alongside the cheer. */
  afterCorrect?: () => Promise<void> | void
  /** What to say about the answer ("It's a circle!"). Said after a miss, and now and then otherwise. */
  teach?: () => Promise<void>
}

interface Props {
  game: string
  title: string
  emoji: string
  rounds: number
  makeRound: (index: number) => ChoiceRound | null
  onDone: () => void
  onExit: () => void
  optionClass?: string
}

/**
 * The shared "pick the right one" engine used by most games.
 * Scaffolding, never a buzzer: first miss replays the prompt and removes the
 * wrong option; second miss highlights the answer for the child to tap.
 */
export function ChoiceGame({ game, title, emoji, rounds, makeRound, onDone, onExit, optionClass }: Props) {
  const { record } = useStore()
  const [index, setIndex] = useState(0)
  const [round, setRound] = useState<ChoiceRound | null>(() => makeRound(0))
  const [removed, setRemoved] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [solved, setSolved] = useState(false)
  const busy = useRef(false)
  const recorded = useRef(false)

  const replay = useCallback(() => {
    void round?.prompt()
  }, [round])

  useEffect(() => {
    if (!round) {
      onDone()
      return
    }
    const t = setTimeout(() => void round.prompt(), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  const next = useCallback(() => {
    const n = index + 1
    if (n >= rounds) {
      onDone()
      return
    }
    setIndex(n)
    setRemoved([])
    setMisses(0)
    setSolved(false)
    recorded.current = false
    busy.current = false
    setRound(makeRound(n))
  }, [index, rounds, makeRound, onDone])

  const choose = async (id: string) => {
    if (!round || busy.current || solved) return
    const right = id === round.answer
    if (!recorded.current) {
      record(round.skill, right, false, game, right ? undefined : { answer: round.answer, chosen: id })
      recorded.current = true
    }
    if (right) {
      busy.current = true
      setSolved(true)
      const extra = round.afterCorrect?.()
      await cheer({ helped: misses > 0, words: round.teach })
      await extra
      next()
      return
    }
    const m = misses + 1
    setMisses(m)
    void playSfx('tryagain')
    if (m === 1) {
      setRemoved((r) => [...r, id])
      busy.current = true
      await wait(350)
      await say(pick(TRY_AGAIN))
      busy.current = false
      void round.prompt()
    } else {
      busy.current = true
      await say('This one! Tap it.')
      busy.current = false
    }
  }

  if (!round) return null
  const visible = round.options.filter((o) => !removed.includes(o.id))

  return (
    <GameFrame title={title} emoji={emoji} onExit={onExit} onReplay={replay} round={index} rounds={rounds}>
      <div className="prompt">{round.promptView}</div>
      <div className={`options options-${visible.length} ${optionClass ?? ''}`}>
        {visible.map((o) => {
          const hint = misses >= 2 && o.id === round.answer
          const done = solved && o.id === round.answer
          return (
            <div key={o.id} className="option-wrap">
              <button
                className={`option ${hint ? 'option-hint' : ''} ${done ? 'option-right' : ''} ${solved && !done ? 'option-fade' : ''}`}
                onClick={() => void choose(o.id)}
                aria-label={o.label}
              >
                {o.view}
                {done && <Burst />}
              </button>
              {o.preview && (
                <button className="preview-btn" onClick={o.preview} aria-label={`Hear ${o.label}`}>
                  🔊
                </button>
              )}
            </div>
          )
        })}
      </div>
    </GameFrame>
  )
}
