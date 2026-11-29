// Number Town, part 2: shape, space and measures.
// Shape Detective, Size Line-up (ordering and heavier/lighter), Number Line Hop
// and Bus Directions (position and direction, with an early-coding plan mode).

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChoiceGame, type ChoiceRound } from '../components/ChoiceGame'
import { cheer } from '../lib/cheer'
import { GameFrame } from '../components/GameFrame'
import { Burst } from '../components/Burst'
import { Pic } from '../components/Pic'
import { Arrow, BusStop } from '../components/Face'
import { useChild, useStore } from '../lib/store'
import { optionCount } from '../lib/learner'
import { pick, randInt, sample, shuffle } from '../lib/random'
import { playSfx, say, sayAll, wait } from '../lib/speech'
import { NUMBER_WORDS } from '../audio/norm'
import { SHAPE_FACTS, type ShapeFacts } from '../data/shapes'
import type { GameProps } from './types'

// ---------------------------------------------------------------------------
// Shapes
const COLOURS = ['#ef6f6c', '#4aa3df', '#f2c230', '#6cc04a', '#b86bd6', '#f28c38']

export interface ShapeDef extends ShapeFacts {
  draw: (fill: string) => ReactNode
}

const poly = (n: number, r = 40, rot = -90) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((rot + (360 / n) * i) * Math.PI) / 180
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')

const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = ((-90 + 36 * i) * Math.PI) / 180
  const r = i % 2 ? 17 : 42
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(53 + r * Math.sin(a)).toFixed(1)}`
}).join(' ')

const line = { stroke: '#3a3a3a', strokeWidth: 2.5, strokeLinejoin: 'round' as const }

const DRAW: Record<string, ShapeDef['draw']> = {
  circle: (f) => <circle cx="50" cy="50" r="38" fill={f} {...line} />,
  square: (f) => <rect x="18" y="18" width="64" height="64" fill={f} {...line} />,
  triangle: (f) => <polygon points={poly(3, 44, -90)} fill={f} {...line} />,
  star: (f) => <polygon points={STAR} fill={f} {...line} />,
  heart: (f) => <path d="M50 86 C14 62 8 40 22 26 C34 14 48 22 50 32 C52 22 66 14 78 26 C92 40 86 62 50 86 Z" fill={f} {...line} />,
  rectangle: (f) => <rect x="8" y="28" width="84" height="44" fill={f} {...line} />,
  oval: (f) => <ellipse cx="50" cy="50" rx="42" ry="27" fill={f} {...line} />,
  pentagon: (f) => <polygon points={poly(5)} fill={f} {...line} />,
  hexagon: (f) => <polygon points={poly(6, 40, 0)} fill={f} {...line} />,
  cube: (f) => (
    <g {...line}>
      <polygon points="22,34 62,34 62,82 22,82" fill={f} />
      <polygon points="22,34 38,18 78,18 62,34" fill={f} opacity="0.75" />
      <polygon points="62,34 78,18 78,66 62,82" fill={f} opacity="0.55" />
    </g>
  ),
  sphere: (f) => (
    <g>
      <circle cx="50" cy="50" r="38" fill={f} {...line} />
      <ellipse cx="50" cy="50" rx="38" ry="11" fill="none" stroke="#3a3a3a" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="36" cy="36" r="9" fill="#fff" opacity="0.55" />
    </g>
  ),
  cylinder: (f) => (
    <g {...line}>
      <path d="M22 24 V76 A28 9 0 0 0 78 76 V24" fill={f} />
      <ellipse cx="50" cy="24" rx="28" ry="9" fill={f} opacity="0.7" />
    </g>
  ),
  cone: (f) => (
    <g {...line}>
      <path d="M50 12 L22 76 A28 9 0 0 0 78 76 Z" fill={f} />
      <ellipse cx="50" cy="76" rx="28" ry="9" fill={f} opacity="0.7" />
    </g>
  ),
}

export const SHAPES: ShapeDef[] = SHAPE_FACTS.map((s) => ({ ...s, draw: DRAW[s.id] }))

export function ShapeView({ shape, fill, turn = 0, scale = 1 }: { shape: ShapeDef; fill: string; turn?: number; scale?: number }) {
  return (
    <svg className="shape-svg" viewBox="0 0 100 100" aria-hidden="true">
      <g transform={`rotate(${turn} 50 50) translate(50 50) scale(${scale}) translate(-50 -50)`}>{shape.draw(fill)}</g>
    </svg>
  )
}

export function ShapeDetective({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const last = useRef('')
  const makeRound = useCallback((): ChoiceRound => {
    const pool = SHAPES.filter((s) => s.age <= p.age)
    // Age 5: sometimes ask by property ("Which shape has five sides?").
    const byProperty = p.age >= 5 && Math.random() < 0.35
    const candidates = pool.filter((s) => s.id !== last.current && (!byProperty || s.property))
    const target = pick(candidates)
    last.current = target.id
    const n = optionCount(p.age, p.skills['math:shape']?.score ?? 0)
    // Don't put an oval next to a "no corners" circle question.
    const others = sample(pool.filter((s) => s.id !== target.id && !(byProperty && target.id === 'circle' && s.id === 'oval') && !(target.solid && s.solid && n <= 2)), n - 1)
    const colours = shuffle(COLOURS)
    const question = byProperty ? `Which shape ${target.property}?` : `Tap the ${target.name}.`
    return {
      skill: 'math:shape',
      answer: target.id,
      options: shuffle([target, ...others]).map((s, i) => ({
        id: s.id,
        label: s.name,
        view: <ShapeView shape={s} fill={colours[i % colours.length]} turn={p.age >= 5 && !s.solid ? pick([0, 0, 20, 45, -30]) : 0} scale={p.age >= 4 ? pick([0.75, 0.9, 1]) : 1} />,
      })),
      prompt: () => say(question),
      promptView: <div className="speech-bubble">{question}</div>,
      teach: () => say(`It's a ${target.name}!`),
    }
  }, [p])
  return <ChoiceGame game="shape-detective" title="Shape Detective" emoji="🔍" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

// ---------------------------------------------------------------------------
// Size Line-up: order by size; and the see-saw (heavier / lighter).
const LINEUP = ['🧸', '🌳', '🏠', '🐟', '🎈', '🌻', '🐘']
const HEAVY: [string, string, string, string][] = [
  ['🐘', 'elephant', '🐭', 'mouse'],
  ['🍉', 'watermelon', '🍒', 'cherry'],
  ['🚗', 'car', '🚲', 'bike'],
  ['🐻', 'bear', '🐝', 'bee'],
  ['🏠', 'house', '🎈', 'balloon'],
  ['🎃', 'pumpkin', '🍓', 'strawberry'],
]

export function SizeLineUp({ onDone, onExit, rounds = 4 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const [index, setIndex] = useState(0)
  const seesaw = p.age >= 4 && index % 2 === 1
  const n = p.age === 3 ? 3 : p.age === 4 ? 4 : 5

  const makeLine = useCallback(() => {
    const emoji = pick(LINEUP)
    const sizes = shuffle(Array.from({ length: n }, (_, i) => 0.42 + (0.58 * i) / (n - 1)))
    return { emoji, items: sizes.map((s, i) => ({ id: i, s })) }
  }, [n])
  const [lineup, setLineup] = useState(makeLine)
  const [placed, setPlaced] = useState<number[]>([])
  const [pair, setPair] = useState(() => pick(HEAVY))
  const [askLight, setAskLight] = useState(false)
  const [misses, setMisses] = useState(0)
  const [solved, setSolved] = useState(false)

  const prompt = useCallback(
    () => (seesaw ? say(askLight ? 'Which is lighter?' : 'Which is heavier?') : say('Tap them from the smallest to the biggest.')),
    [seesaw, askLight],
  )
  useEffect(() => {
    const t = setTimeout(() => void prompt(), 300)
    return () => clearTimeout(t)
  }, [index, prompt])

  const nextRound = async () => {
    await wait(150)
    if (index + 1 >= rounds) return onDone()
    setIndex(index + 1)
    setMisses(0)
    setSolved(false)
    setPlaced([])
    setLineup(makeLine())
    setPair(pick(HEAVY))
    setAskLight(p.age >= 5 && Math.random() < 0.5)
  }

  const order = [...lineup.items].sort((a, b) => a.s - b.s).map((x) => x.id)
  const tapItem = async (id: number) => {
    if (solved || placed.includes(id)) return
    if (id === order[placed.length]) {
      void playSfx('blip', 1 + placed.length * 0.1)
      const next = [...placed, id]
      setPlaced(next)
      if (next.length === order.length) {
        setSolved(true)
        record('math:measure', misses === 0, false, 'size-line-up')
        await cheer({ helped: misses > 0 })
        void nextRound()
      }
    } else {
      void playSfx('tryagain')
      setMisses((m) => m + 1)
      await say(placed.length === 0 ? 'Find the smallest one.' : 'Find the next smallest.')
    }
  }

  const tapSide = async (heavySide: boolean) => {
    if (solved) return
    const right = askLight ? !heavySide : heavySide
    if (misses === 0) record('math:measure', right, false, 'size-line-up')
    if (right) {
      setSolved(true)
      await cheer({ helped: misses > 0, words: () => say('The heavy side goes down!') })
      void nextRound()
    } else {
      void playSfx('tryagain')
      setMisses((m) => m + 1)
      await say('Look at the see-saw. The heavy side goes down.')
    }
  }

  const [heavyE, heavyName, lightE, lightName] = pair
  const heavyLeft = index % 4 === 1
  return (
    <GameFrame title="Size Line-up" emoji="📏" onExit={onExit} onReplay={() => void prompt()} round={index} rounds={rounds}>
      {seesaw ? (
        <div className="seesaw">
          <div className="speech-bubble">{askLight ? 'Which is lighter?' : 'Which is heavier?'}</div>
          <div className={`seesaw-beam ${heavyLeft ? 'tilt-left' : 'tilt-right'}`}>
            {[heavyLeft, !heavyLeft].map((isHeavy, k) => (
              <button key={k} className={`seesaw-seat ${solved && isHeavy !== askLight ? 'option-right' : ''} ${misses >= 2 && isHeavy !== askLight ? 'option-hint' : ''}`} onClick={() => void tapSide(isHeavy)} aria-label={isHeavy ? heavyName : lightName}>
                <Pic e={isHeavy ? heavyE : lightE} />
              </button>
            ))}
          </div>
          <div className="seesaw-pivot" />
        </div>
      ) : (
        <>
          <div className="speech-bubble">Smallest to biggest</div>
          <div className="lineup-shelf">
            {lineup.items.map((it) => (
              <button key={it.id} className={`lineup-item ${placed.includes(it.id) ? 'lineup-gone' : ''} ${misses >= 2 && it.id === order[placed.length] ? 'option-hint' : ''}`} style={{ fontSize: `${it.s * 16}vmin` }} onClick={() => void tapItem(it.id)} aria-label={`Size ${Math.round(it.s * 10)}`}>
                <Pic e={lineup.emoji} />
              </button>
            ))}
          </div>
          <div className="lineup-row" aria-label="Line-up">
            {order.map((id, k) => {
              const it = lineup.items.find((x) => x.id === id)!
              return (
                <span key={k} className="lineup-slot" style={{ fontSize: `${it.s * 10}vmin` }}>
                  {placed.includes(id) ? <Pic e={lineup.emoji} /> : null}
                </span>
              )
            })}
            {solved && <Burst />}
          </div>
        </>
      )}
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Number Line Hop
const HOP_MS = 230

function NumberTrack({ from, to, start, target }: { from: number; to: number; start: number; target: number | null }) {
  const [at, setAt] = useState(start)
  useEffect(() => setAt(start), [start])
  useEffect(() => {
    const hop = () => {
      if (target === null) return
      let cur = start
      const step = target > start ? 1 : -1
      const t = setInterval(() => {
        if (cur === target) return clearInterval(t)
        cur += step
        setAt(cur)
        void playSfx('blip', 1 + Math.abs(cur - start) * 0.08)
      }, HOP_MS)
    }
    window.addEventListener('sprout:hop', hop)
    return () => window.removeEventListener('sprout:hop', hop)
  }, [start, target])
  return (
    <div className="track" style={{ gridTemplateColumns: `repeat(${to - from + 1}, minmax(0, 1fr))` }}>
      {Array.from({ length: to - from + 1 }, (_, i) => {
        const n = from + i
        return (
          <div key={n} className={`track-cell ${n === start ? 'track-start' : ''}`}>
            <span className="track-bunny">{n === at ? <Pic e="🐰" /> : null}</span>
            <span className="track-num">{n}</span>
          </div>
        )
      })}
    </div>
  )
}

type HopKind = 'hop' | 'after' | 'before' | 'more' | 'less'

export function NumberLineHop({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound => {
    const top = p.age >= 5 ? 20 : 10
    const kinds: HopKind[] = p.age >= 5 ? ['hop', 'hop', 'after', 'before', 'more', 'less'] : ['hop', 'hop', 'after']
    const kind = pick(kinds)
    let start: number, answer: number, words: string[]
    if (kind === 'hop') {
      const k = randInt(1, p.age >= 5 ? 5 : 3)
      start = randInt(0, top - k)
      answer = start + k
      words = [`Bunny is on ${NUMBER_WORDS[start]}.`, `Hop ${NUMBER_WORDS[k]} more. Where will bunny land?`]
    } else if (kind === 'after' || kind === 'more') {
      start = randInt(0, top - 1)
      answer = start + 1
      words = [kind === 'after' ? `What comes after ${NUMBER_WORDS[start]}?` : `What is one more than ${NUMBER_WORDS[start]}?`]
    } else {
      start = randInt(1, top)
      answer = start - 1
      words = [kind === 'before' ? `What comes before ${NUMBER_WORDS[start]}?` : `What is one less than ${NUMBER_WORDS[start]}?`]
    }
    // Show 11 numbers around the question so the track fits on a phone.
    const from = Math.max(0, Math.min(top - 10, Math.min(start, answer) - 2))
    const to = from + 10
    const opts = shuffle([answer, ...sample([answer - 2, answer - 1, answer + 1, answer + 2].filter((v) => v >= 0 && v <= top && v !== answer), optionCount(p.age, 0) - 1)])
    return {
      skill: 'math:numberline',
      answer: String(answer),
      options: opts.map((v) => ({ id: String(v), label: String(v), view: <span className="numeral">{v}</span> })),
      prompt: () => sayAll(words),
      promptView: <NumberTrack from={from} to={to} start={start} target={answer} />,
      afterCorrect: async () => {
        window.dispatchEvent(new Event('sprout:hop'))
        await wait(HOP_MS * Math.abs(answer - start) + 150)
      },
      teach: () => say(NUMBER_WORDS[answer]),
    }
  }, [p])
  return <ChoiceGame game="number-line" title="Number Line Hop" emoji="🐰" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-numbers" />
}

// ---------------------------------------------------------------------------
// Bus Directions: drive the bus to the stop. Age 5 plans the whole route first.
type Dir = 'up' | 'down' | 'left' | 'right'
const DELTA: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

interface Board {
  cols: number
  rows: number
  bus: [number, number]
  stop: [number, number]
  trees: [number, number][]
  best: number
}

const same = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1]

/** Shortest number of moves from a to b avoiding trees (breadth-first search). */
export function shortestPath(b: Omit<Board, 'best'>): number {
  const key = (c: [number, number]) => `${c[0]},${c[1]}`
  const blocked = new Set(b.trees.map(key))
  const seen = new Set([key(b.bus)])
  let frontier: [number, number][] = [b.bus]
  for (let d = 0; frontier.length; d++) {
    const next: [number, number][] = []
    for (const c of frontier) {
      if (same(c, b.stop)) return d
      for (const [dx, dy] of Object.values(DELTA)) {
        const n: [number, number] = [c[0] + dx, c[1] + dy]
        if (n[0] < 0 || n[1] < 0 || n[0] >= b.cols || n[1] >= b.rows || blocked.has(key(n)) || seen.has(key(n))) continue
        seen.add(key(n))
        next.push(n)
      }
    }
    frontier = next
  }
  return -1
}

function makeBoard(age: number): Board {
  const cols = age >= 5 ? 5 : 4
  const rows = age >= 5 ? 4 : 3
  for (;;) {
    const cells: [number, number][] = []
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) cells.push([x, y])
    const [bus, stop, ...rest] = shuffle(cells)
    const trees = age >= 5 ? rest.slice(0, 3) : []
    const board = { cols, rows, bus, stop, trees }
    const best = shortestPath(board)
    if (best >= 3 && best <= (age >= 5 ? 6 : 4)) return { ...board, best }
  }
}

export function BusDirections({ onDone, onExit, rounds = 3 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const planMode = p.age >= 5
  const [index, setIndex] = useState(0)
  const [board, setBoard] = useState(() => makeBoard(p.age))
  const [bus, setBus] = useState<[number, number]>(board.bus)
  const [plan, setPlan] = useState<Dir[]>([])
  const [moves, setMoves] = useState(0)
  const [running, setRunning] = useState(false)
  const [arrived, setArrived] = useState(false)
  const failed = useRef(false)

  const intro = useCallback(() => say(planMode ? 'Plan the way to the bus stop, then press go!' : 'Drive the bus to the bus stop!'), [planMode])
  useEffect(() => {
    const t = setTimeout(() => void intro(), 300)
    return () => clearTimeout(t)
  }, [index, intro])

  const step = (from: [number, number], d: Dir): [number, number] | 'edge' | 'tree' => {
    const n: [number, number] = [from[0] + DELTA[d][0], from[1] + DELTA[d][1]]
    if (n[0] < 0 || n[1] < 0 || n[0] >= board.cols || n[1] >= board.rows) return 'edge'
    if (board.trees.some((t) => same(t, n))) return 'tree'
    return n
  }

  const success = async (count: number) => {
    setArrived(true)
    record('math:directions', !failed.current && count <= board.best + 2, false, 'bus-directions')
    void playSfx('fanfare')
    if (failed.current) await say('You made it to the bus stop!')
    await wait(900)
    if (index + 1 >= rounds) return onDone()
    const b = makeBoard(p.age)
    setIndex(index + 1)
    setBoard(b)
    setBus(b.bus)
    setPlan([])
    setMoves(0)
    setArrived(false)
    failed.current = false
  }

  const drive = async (d: Dir) => {
    if (arrived || running) return
    if (planMode) {
      if (plan.length < 10) {
        void playSfx('tap')
        setPlan([...plan, d])
      }
      return
    }
    const r = step(bus, d)
    if (r === 'edge' || r === 'tree') {
      void playSfx('tryagain')
      void say(r === 'tree' ? 'Oops! Something is in the way.' : "Bump! That's the edge.")
      return
    }
    void playSfx('pop')
    setBus(r)
    const m = moves + 1
    setMoves(m)
    if (same(r, board.stop)) void success(m)
  }

  const go = async () => {
    if (running || !plan.length) return
    setRunning(true)
    let cur = board.bus
    setBus(cur)
    for (const d of plan) {
      await wait(450)
      const r = step(cur, d)
      if (r === 'edge' || r === 'tree') {
        void playSfx('tryagain')
        await say(r === 'tree' ? 'Oops! Something is in the way.' : "Bump! That's the edge.")
        break
      }
      cur = r
      setBus(cur)
      void playSfx('pop')
    }
    await wait(300)
    if (same(cur, board.stop)) {
      setRunning(false)
      void success(plan.length)
      return
    }
    failed.current = true
    await say("Not quite. Let's try again.")
    setBus(board.bus)
    setRunning(false)
  }

  const cells = useMemo(() => {
    const out: [number, number][] = []
    for (let y = 0; y < board.rows; y++) for (let x = 0; x < board.cols; x++) out.push([x, y])
    return out
  }, [board])

  return (
    <GameFrame title="Bus Directions" emoji="🚌" onExit={onExit} onReplay={() => void intro()} round={index} rounds={rounds}>
      <div className="bus-grid" style={{ gridTemplateColumns: `repeat(${board.cols}, 1fr)` }}>
        {cells.map((c) => (
          <div key={`${c[0]}-${c[1]}`} className="bus-cell">
            {same(c, bus) ? <Pic e="🚌" /> : same(c, board.stop) ? <BusStop /> : board.trees.some((t) => same(t, c)) ? <Pic e="🌳" /> : null}
            {arrived && same(c, bus) && <Burst />}
          </div>
        ))}
      </div>
      {planMode && (
        <div className="plan" aria-label="Your plan">
          {plan.length === 0 ? <span className="plan-empty">Tap arrows to plan the way</span> : plan.map((d, i) => <Arrow key={i} dir={d} />)}
        </div>
      )}
      <div className="bus-controls">
        {(['left', 'up', 'down', 'right'] as Dir[]).map((d) => (
          <button key={d} className="arrow-btn" onClick={() => void drive(d)} aria-label={d} disabled={running}>
            <Arrow dir={d} />
          </button>
        ))}
        {planMode && (
          <>
            <button className="arrow-btn" onClick={() => setPlan(plan.slice(0, -1))} aria-label="Remove last arrow" disabled={running || !plan.length}>
              ⌫
            </button>
            <button className="big-btn go-btn" onClick={() => void go()} disabled={running || !plan.length}>
              ▶ Go
            </button>
          </>
        )}
      </div>
    </GameFrame>
  )
}
