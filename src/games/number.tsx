// Number Town: counting, subitising, numerals, comparing, number bonds and patterns.

import { useCallback, useEffect, useState } from 'react'
import { Pic } from '../components/Pic'
import { ChoiceGame, type ChoiceRound } from '../components/ChoiceGame'
import { GameFrame } from '../components/GameFrame'
import { Burst } from '../components/Burst'
import { useChild, useStore } from '../lib/store'
import { numberRange } from '../lib/curriculum'
import { optionCount } from '../lib/learner'
import { pick, randInt, sample, shuffle, PRAISE } from '../lib/random'
import { playSfx, say, sayAll, wait } from '../lib/speech'
import type { GameProps } from './types'

const CRITTERS = ['🐞', '🐸', '🐥', '🐟', '🐌', '🐝', '🦋', '🐢', '🐰', '🐭']
const FRUIT = ['🍎', '🍓', '🍊', '🍌', '🍐', '🍒', '🍇']
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

/** Distinct numeric options around the answer, within 1..max. */
function numberOptions(answer: number, n: number, max: number, min = 1): number[] {
  const near = shuffle(
    Array.from({ length: max - min + 1 }, (_, i) => i + min).filter((v) => v !== answer),
  ).sort((a, b) => Math.abs(a - answer) - Math.abs(b - answer))
  return shuffle([answer, ...near.slice(0, n - 1)])
}

const Num = ({ n }: { n: number }) => <span className="numeral">{n}</span>

// ---------------------------------------------------------------------------
// Count the Critters: tap each one to count it, then say how many.
export function CountCritters({ onDone, onExit, rounds = 4 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const max = Math.min(numberRange(p), p.age === 5 ? 15 : 10)
  const makeSet = useCallback(() => {
    const n = randInt(p.age === 3 ? 1 : 3, max)
    const emoji = pick(CRITTERS)
    // Scatter without overlap on a coarse grid.
    const cells = sample(Array.from({ length: 24 }, (_, i) => i), n)
    return { n, emoji, spots: cells.map((c) => ({ x: (c % 6) * 16 + 4 + randInt(0, 6), y: Math.floor(c / 6) * 24 + 4 + randInt(0, 8) })) }
  }, [p.age, max])
  const [index, setIndex] = useState(0)
  const [set, setSet] = useState(makeSet)
  const [counted, setCounted] = useState<number[]>([])
  const [misses, setMisses] = useState(0)
  const [solved, setSolved] = useState(false)
  const [removed, setRemoved] = useState<number[]>([])
  const [opts, setOpts] = useState<number[]>([])

  useEffect(() => {
    setCounted([])
    setMisses(0)
    setSolved(false)
    setRemoved([])
    setOpts(numberOptions(set.n, optionCount(p.age, p.skills['math:count']?.score ?? 0), max))
    const t = setTimeout(() => void say('Tap each one to count it.'), 300)
    return () => clearTimeout(t)
  }, [set]) // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (i: number) => {
    if (counted.includes(i)) return
    const next = [...counted, i]
    setCounted(next)
    void playSfx('blip', 1 + next.length * 0.07)
    void say(WORDS[next.length] ?? String(next.length))
    if (next.length === set.n) setTimeout(() => void say('How many are there?'), 700)
  }
  const choose = async (v: number) => {
    if (solved) return
    if (misses === 0) record('math:count', v === set.n, false, 'count-critters')
    if (v === set.n) {
      setSolved(true)
      void playSfx('correct')
      await sayAll([pick(PRAISE), `${WORDS[set.n]}!`])
      await wait(400)
      if (index + 1 >= rounds) return onDone()
      setIndex(index + 1)
      setSet(makeSet())
    } else {
      void playSfx('tryagain')
      setMisses((m) => m + 1)
      if (misses === 0) setRemoved((r) => [...r, v])
      await (misses === 0 ? say("Let's count them again together.") : sayAll([`It's ${WORDS[set.n]}.`, `Tap ${WORDS[set.n]}.`]))
      if (misses === 0) {
        setCounted([])
      }
    }
  }
  const allCounted = counted.length === set.n

  return (
    <GameFrame title="Count the Critters" emoji="🐞" onExit={onExit} onReplay={() => void say(allCounted ? 'How many are there?' : 'Tap each one to count it.')} round={index} rounds={rounds}>
      <div className="meadow">
        {set.spots.map((s, i) => (
          <button key={i} className={`critter ${counted.includes(i) ? 'critter-counted' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} onClick={() => tap(i)} aria-label={`Critter ${i + 1}`}>
            <Pic e={set.emoji} />
            {counted.includes(i) && <span className="critter-num">{counted.indexOf(i) + 1}</span>}
          </button>
        ))}
      </div>
      <div className={`options options-${opts.length} options-numbers ${allCounted ? '' : 'options-waiting'}`}>
        {opts.filter((v) => !removed.includes(v)).map((v) => (
          <div key={v} className="option-wrap">
            <button className={`option ${misses >= 2 && v === set.n ? 'option-hint' : ''} ${solved && v === set.n ? 'option-right' : ''}`} onClick={() => void choose(v)} aria-label={String(v)} disabled={!allCounted}>
              <Num n={v} />
              {solved && v === set.n && <Burst />}
            </button>
          </div>
        ))}
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Flash Peek: subitising — how many dots? (shown for a moment)
const DICE: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 30], [70, 70]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 78], [70, 78]],
}

/** Shows the dots briefly; re-shows whenever the round's prompt fires a peek event. */
function Peek({ n, frame }: { n: number; frame: boolean }) {
  const [shown, setShown] = useState(true)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const show = () => {
      setShown(true)
      clearTimeout(t)
      t = setTimeout(() => setShown(false), n <= 3 ? 1300 : 1700)
    }
    show()
    window.addEventListener('sprout:peek', show)
    return () => {
      clearTimeout(t)
      window.removeEventListener('sprout:peek', show)
    }
  }, [n])
  return (
    <div className={`peek ${frame ? 'peek-frame' : ''}`} aria-label={shown ? `${n} dots` : 'Dots hidden'}>
      {frame ? (
        <div className="ten-frame">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="tf-cell">{shown && i < n && <span className="tf-dot" />}</span>
          ))}
        </div>
      ) : (
        <svg viewBox="0 0 100 100" className="die">
          <rect x="4" y="4" width="92" height="92" rx="16" fill="#fff" stroke="#3a3a3a" strokeWidth="3" />
          {shown && DICE[n].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill="#3a3a3a" />)}
          {!shown && <text x="50" y="62" textAnchor="middle" fontSize="36">❓</text>}
        </svg>
      )}
    </div>
  )
}

export function FlashPeek({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound => {
    const max = p.age === 3 ? 3 : p.age === 4 ? 5 : 10
    const n = randInt(1, max)
    const frame = n > 6
    const opts = numberOptions(n, optionCount(p.age, p.skills['math:subitise']?.score ?? 0), max)
    return {
      skill: 'math:subitise',
      answer: String(n),
      options: opts.map((v) => ({ id: String(v), label: String(v), view: <Num n={v} /> })),
      prompt: async () => {
        window.dispatchEvent(new Event('sprout:peek'))
        void playSfx('whoosh')
        await say('Quick! How many dots?')
      },
      promptView: <Peek key={Math.random()} n={n} frame={frame} />,
      afterCorrect: () => say(WORDS[n]),
    }
  }, [p])
  return <ChoiceGame game="flash-peek" title="Flash Peek" emoji="🎲" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-numbers" />
}

// ---------------------------------------------------------------------------
// More or Fewer: which plate has more?
function Plate({ n, emoji }: { n: number; emoji: string }) {
  return (
    <span className="plate">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="plate-item"><Pic e={emoji} /></span>
      ))}
    </span>
  )
}

export function MoreOrFewer({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound => {
    const max = p.age === 3 ? 5 : 10
    const a = randInt(1, max)
    let b = randInt(1, max)
    while (b === a || (p.age === 3 && Math.abs(a - b) < 2)) b = randInt(1, max)
    const askFewer = p.age >= 4 && Math.random() < 0.4
    const emoji = pick(FRUIT)
    const answer = askFewer ? (a < b ? 'left' : 'right') : a > b ? 'left' : 'right'
    const word = askFewer ? 'fewer' : 'more'
    return {
      skill: 'math:compare',
      answer,
      options: [
        { id: 'left', label: `${a}`, view: <Plate n={a} emoji={emoji} /> },
        { id: 'right', label: `${b}`, view: <Plate n={b} emoji={emoji} /> },
      ],
      prompt: () => say(`Which plate has ${word}?`),
      promptView: <div className="speech-bubble">Which plate has <strong>{word}</strong>?</div>,
      afterCorrect: () => say(`${WORDS[Math.max(a, b)]} is more than ${WORDS[Math.min(a, b)]}.`),
    }
  }, [p])
  return <ChoiceGame game="more-or-fewer" title="More or Fewer?" emoji="🍎" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-plates" />
}

// ---------------------------------------------------------------------------
// Numeral Match: hear and see a number, find the group with that many.
export function NumeralMatch({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound => {
    const max = p.age === 3 ? 5 : 10
    const n = randInt(1, max)
    const emoji = pick(FRUIT)
    const opts = numberOptions(n, Math.min(optionCount(p.age, p.skills['math:numeral']?.score ?? 0), 3), max)
    return {
      skill: 'math:numeral',
      answer: String(n),
      options: opts.map((v) => ({ id: String(v), label: `${v} ${emoji}`, view: <Plate n={v} emoji={emoji} /> })),
      prompt: () => say(`Find ${WORDS[n]}`),
      promptView: <span className="numeral numeral-big">{n}</span>,
      afterCorrect: () => sayAll(Array.from({ length: n }, (_, i) => WORDS[i + 1]), 0),
    }
  }, [p])
  return <ChoiceGame game="numeral-match" title="Number Match" emoji="🔢" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-plates" />
}

// ---------------------------------------------------------------------------
// Number Blocks Builder: number bonds — how many more to make the tower?
function Tower({ have, total }: { have: number; total: number }) {
  return (
    <div className="tower" aria-label={`${have} blocks, room for ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`block ${i < have ? 'block-full' : 'block-empty'}`} style={{ ['--i' as string]: i }} />
      ))}
    </div>
  )
}

export function NumberBonds({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound => {
    const total = p.age <= 4 ? randInt(3, 5) : randInt(4, 10)
    const have = randInt(1, total - 1)
    const need = total - have
    const opts = numberOptions(need, optionCount(p.age, p.skills['math:bonds']?.score ?? 0), total, 1)
    return {
      skill: 'math:bonds',
      answer: String(need),
      options: opts.map((v) => ({ id: String(v), label: String(v), view: <Num n={v} /> })),
      prompt: () => sayAll([`This tower has ${WORDS[have]}.`, `How many more to make ${WORDS[total]}?`]),
      promptView: (
        <div className="bond-prompt">
          <Tower have={have} total={total} />
          <span className="numeral">{have} + ? = {total}</span>
        </div>
      ),
      afterCorrect: () => say(`${WORDS[have]} and ${WORDS[need]} make ${WORDS[total]}`),
    }
  }, [p])
  return <ChoiceGame game="number-bonds" title="Block Builder" emoji="🧱" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-numbers" />
}

// ---------------------------------------------------------------------------
// Pattern Train: what comes next?
const PATTERN_SETS = [['🍎', '🍌', '🍇'], ['🐕', '🐈', '🐭'], ['⭐', '🌙', '☀️'], ['🚗', '🚌', '🚂'], ['🐟', '🐢', '🐸']]

export function PatternTrain({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound => {
    const kinds = p.age === 3 ? ['AB'] : p.age === 4 ? ['AB', 'AAB', 'ABB'] : ['AB', 'AAB', 'ABB', 'ABC']
    const kind = pick(kinds)
    const set = shuffle(pick(PATTERN_SETS))
    const unit = kind.split('').map((ch) => set[ch.charCodeAt(0) - 65])
    const len = unit.length * 2 + 1
    const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length])
    const answer = unit[len % unit.length]
    const opts = shuffle(Array.from(new Set([answer, ...set])).slice(0, Math.max(2, Math.min(3, optionCount(p.age, 0)))))
    if (!opts.includes(answer)) opts[0] = answer
    return {
      skill: 'math:pattern',
      answer,
      options: opts.map((e) => ({ id: e, label: e, view: <span className="pic"><Pic e={e} /></span> })),
      prompt: () => say('What comes next on the pattern train?'),
      promptView: (
        <div className="pattern-row">
          <span aria-hidden="true">🚂</span>
          {seq.map((e, i) => (
            <span key={i} className="pattern-car"><Pic e={e} /></span>
          ))}
          <span className="pattern-car pattern-gap">❓</span>
        </div>
      ),
    }
  }, [p])
  return <ChoiceGame game="pattern-train" title="Pattern Train" emoji="🚃" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

