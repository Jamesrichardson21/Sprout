// Mark Makers: tracing (patterns, letters, numbers, pictures), hand-eye
// coordination, dot-to-dot and free drawing.

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Pic, picUrl } from '../components/Pic'
import { timeToTalk } from '../lib/cheer'
import { GameFrame } from '../components/GameFrame'
import { Tracer } from '../components/Tracer'
import { Burst } from '../components/Burst'
import { useChild, useStore } from '../lib/store'
import { pickPractice, traceItems } from '../lib/curriculum'
import { supportLevel } from '../lib/learner'
import { pick, randInt, sample, PRAISE } from '../lib/random'
import { playSfx, playSound, say, sayAll, wait } from '../lib/speech'
import { loadGallery, saveDrawing, type Drawing } from '../lib/profile'
import { SOUNDS } from '../data/sounds'
import { SHAPE_BY_ID, arc, join, line, type Pt, type TraceShape } from '../data/tracing'
import { resample } from '../lib/trace'
import type { GameProps } from './types'
import { describeShape } from '../audio/lines'

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const COUNT_EMOJI = ['🍓', '🐥', '⭐', '🎈', '🐟']

const traceSkill = (s: TraceShape) => `trace:${s.id}`

const describe = (s: TraceShape) => describeShape(s.kind, s.label)

// ---------------------------------------------------------------------------
// Trace It: one game, four kinds of shape.
interface TraceGameProps extends GameProps {
  kind: TraceShape['kind']
}

const KIND_TITLE: Record<TraceShape['kind'], [string, string]> = {
  pattern: ['Pattern Paths', '〰️'],
  letter: ['Letter Tracing', '✏️'],
  digit: ['Number Tracing', '🔢'],
  picture: ['Picture Tracing', '🏠'],
}

export function TraceGame({ kind, onDone, onExit, rounds = 3, focus }: TraceGameProps) {
  const p = useChild()
  const { record } = useStore()
  const items = useMemo(() => traceItems(p, kind), [p.age, p.phonicsStage, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  const choose = useCallback(
    (avoid?: TraceShape) => (focus && SHAPE_BY_ID[focus]) || pickPractice(items, traceSkill, p, avoid) || items[0],
    [items, focus, p],
  )
  const [index, setIndex] = useState(0)
  const [shape, setShape] = useState<TraceShape>(() => choose())
  const [support] = useState(() => supportLevel(p.skills[traceSkill(shape)]))
  const [celebrate, setCelebrate] = useState(false)
  const [title, emoji] = KIND_TITLE[kind]

  const intro = useCallback(() => sayAll([`Let's trace ${describe(shape)}.`, 'Start at the green dot.']), [shape])
  useEffect(() => {
    const t = setTimeout(() => void intro(), 300)
    return () => clearTimeout(t)
  }, [intro])

  const complete = async ({ offTrack }: { offTrack: number }) => {
    record(traceSkill(shape), true, support === 0 || offTrack > 3, `trace-${kind}`)
    setCelebrate(true)
    void playSfx('sparkle')
    if (timeToTalk()) await say(pick(PRAISE))
    if (kind === 'letter') {
      const snd = SOUNDS.find((s) => s.grapheme === shape.label)
      if (snd) {
        await playSound(snd.id)
        await say(`as in ${snd.keyword}`)
      }
    } else if (kind === 'digit') {
      const n = Number(shape.label)
      await sayAll(Array.from({ length: n }, (_, i) => NUMBER_WORDS[i + 1]), 0)
      await say(n === 0 ? 'Zero means none!' : `${NUMBER_WORDS[n]}!`)
    } else if (kind === 'picture') {
      await say(`You drew a ${shape.label}!`)
    }
    await wait(600)
    if (index + 1 >= rounds) return onDone()
    setCelebrate(false)
    setIndex(index + 1)
    setShape(choose(shape))
  }

  const n = Number(shape.label)
  return (
    <GameFrame title={title} emoji={emoji} onExit={onExit} onReplay={() => void intro()} round={index} rounds={rounds} className={p.settings.leftHanded ? 'left-handed' : ''}>
      <div className="trace-stage">
        <div className="trace-side">
          {kind === 'picture' && shape.emoji && <span className="pic pic-big"><Pic e={shape.emoji} label={shape.label} /></span>}
          {kind === 'letter' && <span className="grapheme grapheme-model">{shape.label}</span>}
          {kind === 'digit' && (
            <div className="count-row">
              {Array.from({ length: n }, (_, i) => (
                <span key={i}><Pic e={COUNT_EMOJI[n % COUNT_EMOJI.length]} /></span>
              ))}
            </div>
          )}
        </div>
        <div className="trace-box">
          <Tracer key={`${shape.id}-${index}`} shape={shape} age={p.age} support={support} leftHanded={p.settings.leftHanded} reducedMotion={p.settings.reducedMotion} onComplete={(s) => void complete(s)} />
          {celebrate && <Burst />}
        </div>
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Catch the Fireflies: tap moving targets (hand-eye coordination).
interface Fly {
  id: number
  x: number
  y: number
  dx: number
  dy: number
}

export function Fireflies({ onDone, onExit }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const target = 10
  const speed = p.age === 3 ? 0.12 : p.age === 4 ? 0.2 : 0.3
  const size = p.age === 3 ? 16 : p.age === 4 ? 13 : 10
  const spawn = useCallback(
    (id: number): Fly => {
      const a = Math.random() * Math.PI * 2
      return { id, x: randInt(10, 85), y: randInt(10, 80), dx: Math.cos(a) * speed, dy: Math.sin(a) * speed }
    },
    [speed],
  )
  const [flies, setFlies] = useState<Fly[]>(() => [spawn(1), spawn(2), spawn(3)])
  const [caught, setCaught] = useState(0)
  const taps = useRef({ hit: 0, total: 0 })
  const nextId = useRef(4)
  const done = useRef(false)

  useEffect(() => {
    void say('Catch the fireflies! Tap them.')
    let raf = 0
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(50, t - last)
      last = t
      if (!p.settings.reducedMotion) {
        setFlies((fs) =>
          fs.map((f) => {
            let { x, y, dx, dy } = f
            x += dx * dt * 0.1
            y += dy * dt * 0.1
            if (x < 3 || x > 92) dx = -dx
            if (y < 3 || y > 85) dy = -dy
            return { ...f, x: Math.max(3, Math.min(92, x)), y: Math.max(3, Math.min(85, y)), dx, dy }
          }),
        )
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [p.settings.reducedMotion])

  const catchFly = (e: PointerEvent, id: number) => {
    e.stopPropagation()
    if (done.current) return
    taps.current.hit += 1
    taps.current.total += 1
    const c = caught + 1
    setCaught(c)
    void playSfx('twinkle', 0.9 + c * 0.05)
    void say(NUMBER_WORDS[c] ?? String(c))
    setFlies((fs) => fs.map((f) => (f.id === id ? spawn(nextId.current++) : f)))
    if (c >= target) {
      done.current = true
      const acc = taps.current.hit / Math.max(1, taps.current.total)
      record('motor:fireflies', acc >= 0.6, false, 'fireflies')
      void sayAll(['Ten fireflies!', pick(PRAISE)]).then(onDone)
    }
  }

  return (
    <GameFrame title="Catch the Fireflies" emoji="✨" onExit={onExit} onReplay={() => void say('Catch the fireflies! Tap them.')}>
      <div className="night-sky" onPointerDown={() => (taps.current.total += 1)}>
        {flies.map((f) => (
          <button key={f.id} className="firefly" style={{ left: `${f.x}%`, top: `${f.y}%`, fontSize: `${size * 0.32}vmin` }} onPointerDown={(e) => catchFly(e, f.id)} aria-label="Firefly">
            ✨
          </button>
        ))}
        <div className="jar" aria-label={`${caught} caught`}>
          🫙 <span>{caught}</span>
        </div>
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Dot-to-Dot: join numbered dots to reveal a picture (control + counting).
const DOT_SHAPES: { id: string; label: string; emoji: string; outline: Pt[] }[] = [
  { id: 'star', label: 'star', emoji: '⭐', outline: SHAPE_BY_ID['picture-star'].strokes[0] },
  { id: 'heart', label: 'heart', emoji: '❤️', outline: join(arc(35, 38, 15, 15, 160, 360), arc(65, 38, 15, 15, 180, 380), line([79.1, 43], [50, 85]), line([50, 85], [20.9, 43])) },
  { id: 'house', label: 'house', emoji: '🏠', outline: join(line([22, 90], [22, 48]), line([22, 48], [50, 14]), line([50, 14], [78, 48]), line([78, 48], [78, 90]), line([78, 90], [22, 90])) },
  { id: 'fish', label: 'fish', emoji: '🐟', outline: join(arc(45, 50, 28, 18, -10, -350), line([72, 53], [92, 68]), line([92, 68], [92, 32]), line([92, 32], [72, 47])) },
  { id: 'balloon', label: 'balloon', emoji: '🎈', outline: arc(50, 45, 28, 32, -90, -440) },
]

/**
 * Spread n dots evenly along the outline, skipping spots that would crowd an
 * earlier dot (e.g. the dip of a heart), so numbers never overlap.
 */
export function sampleDots(outline: Pt[], n: number, minGap = 10): Pt[] {
  const pts = resample(outline, 1)
  const chosen: Pt[] = []
  const step = (pts.length - 1) / n
  for (let i = 0; i < n; i++) {
    const ideal = Math.floor(i * step)
    let pickAt = -1
    for (let k = 0; k < Math.floor(step); k++) {
      const cand = pts[Math.min(pts.length - 1, ideal + k)]
      if (chosen.every((c) => Math.hypot(c[0] - cand[0], c[1] - cand[1]) >= minGap)) {
        pickAt = ideal + k
        break
      }
    }
    if (pickAt >= 0) chosen.push(pts[pickAt])
  }
  return chosen
}

/** Label position just outside the shape, away from its centre. */
function labelAt([x, y]: Pt, centre: Pt): Pt {
  const dx = x - centre[0]
  const dy = y - centre[1]
  const len = Math.hypot(dx, dy) || 1
  return [x + (dx / len) * 7, y + (dy / len) * 7 + 1.6]
}

export function DotToDot({ onDone, onExit }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const n = p.age === 3 ? 6 : p.age === 4 ? 10 : 15
  const [shape] = useState(() => pick(DOT_SHAPES))
  const dots = useMemo(() => sampleDots(shape.outline, n), [shape, n])
  const centre = useMemo<Pt>(() => [dots.reduce((t, d) => t + d[0], 0) / dots.length, dots.reduce((t, d) => t + d[1], 0) / dots.length], [dots])
  const total = dots.length
  const [reached, setReached] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    void say('Join the dots. Start at number one.')
  }, [])

  const tap = async (i: number) => {
    if (finished) return
    if (i !== reached) {
      setWrong((w) => w + 1)
      void say(`Find number ${reached + 1}.`)
      return
    }
    const r = reached + 1
    setReached(r)
    void playSfx('blip', 0.8 + r * 0.06)
    void say(String(r))
    if (r === total) {
      setFinished(true)
      void playSfx('fanfare')
      record('motor:dots', wrong <= 2, wrong > 2, 'dot-to-dot')
      await wait(500)
      await sayAll([`It's a ${shape.label}!`, pick(PRAISE)])
      await wait(800)
      onDone()
    }
  }

  const poly = dots.slice(0, reached).map(([x, y]) => `${x},${y}`).join(' ')
  return (
    <GameFrame title="Dot-to-Dot" emoji="🔵" onExit={onExit} onReplay={() => void say(`Find number ${reached + 1}.`)}>
      <div className="trace-box">
        <svg className="tracer dots-svg" viewBox="0 0 100 100" role="img" aria-label="Dot to dot">
          {finished && <path d={shape.outline.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') + 'Z'} className="dots-fill" />}
          {reached > 1 && <polyline points={poly + (finished ? ` ${dots[0][0]},${dots[0][1]}` : '')} className="trace-ink" fill="none" />}
          {dots.map(([x, y], i) => {
            const [lx, ly] = labelAt([x, y], centre)
            return (
              <g key={i} onClick={() => void tap(i)} className={`dot-pt ${i < reached ? 'dot-done' : i === reached ? 'dot-next' : ''}`}>
                <circle cx={x} cy={y} r={p.age === 3 ? 4.5 : 3.4} />
                <circle cx={x} cy={y} r={7} className="dot-hit" />
                <text x={lx} y={ly} textAnchor="middle">{i + 1}</text>
              </g>
            )
          })}
          {finished && <image href={picUrl(shape.emoji)} x="38" y="38" width="24" height="24" />}
        </svg>
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Free Draw: blank page, colours, brush sizes, stamps and My Gallery.
const COLOURS = ['#222222', '#e63946', '#f4a261', '#f2c230', '#2a9d8f', '#3a86ff', '#8338ec', '#ff70a6', '#8d5524', '#ffffff']
const SIZES = [6, 14, 28]
const STAMPS = ['⭐', '🌸', '🐞', '☀️', '❤️', '🐟']

export function FreeDraw({ onExit }: GameProps) {
  const p = useChild()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [colour, setColour] = useState(COLOURS[1])
  const [size, setSize] = useState(SIZES[1])
  const [stamp, setStamp] = useState<string | null>(null)
  const [gallery, setGallery] = useState<Drawing[]>(() => loadGallery(p.id))
  const [showGallery, setShowGallery] = useState(false)
  const drawing = useRef(false)
  const last = useRef<[number, number] | null>(null)

  useEffect(() => {
    void say('Draw anything you like!')
    const c = canvas.current
    if (!c) return
    const r = c.getBoundingClientRect()
    c.width = Math.max(300, Math.floor(r.width * 2))
    c.height = Math.max(200, Math.floor(r.height * 2))
    const ctx = c.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, c.width, c.height)
    }
  }, [])

  const pos = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = canvas.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * canvas.current!.width, ((e.clientY - r.top) / r.height) * canvas.current!.height]
  }

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const pt = pos(e)
    if (stamp) {
      const url = picUrl(stamp)
      const s = size * 5
      if (url) {
        const img = new Image()
        img.onload = () => ctx.drawImage(img, pt[0] - s / 2, pt[1] - s / 2, s, s)
        img.src = url
      } else {
        ctx.font = `${s}px serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(stamp, pt[0], pt[1])
      }
      void playSfx('pop')
      return
    }
    drawing.current = true
    last.current = pt
    canvas.current!.setPointerCapture(e.pointerId)
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.arc(pt[0], pt[1], size, 0, Math.PI * 2)
    ctx.fill()
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const pt = pos(e)
    ctx.strokeStyle = colour
    ctx.lineWidth = size * 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(...last.current)
    ctx.lineTo(...pt)
    ctx.stroke()
    last.current = pt
  }
  const up = () => {
    drawing.current = false
    last.current = null
  }
  const clear = () => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (c && ctx) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, c.width, c.height)
    }
  }
  const save = () => {
    const c = canvas.current
    if (!c) return
    // Shrink before saving so the gallery stays small on the device.
    const small = document.createElement('canvas')
    small.width = 480
    small.height = Math.round((480 * c.height) / c.width)
    small.getContext('2d')?.drawImage(c, 0, 0, small.width, small.height)
    setGallery(saveDrawing(p.id, small.toDataURL('image/jpeg', 0.7)))
    void playSfx('ding')
    void say('Saved to your gallery!')
  }

  return (
    <GameFrame title="Free Draw" emoji="🎨" onExit={showGallery ? () => setShowGallery(false) : onExit}>
      {showGallery ? (
        <div className="gallery">
          {gallery.length === 0 && <p className="empty-note">Your saved pictures will appear here.</p>}
          {gallery.map((d) => (
            <img key={d.id} src={d.data} alt="Saved drawing" />
          ))}
        </div>
      ) : (
        <div className="draw">
          <div className="palette" role="toolbar" aria-label="Colours">
            {COLOURS.map((c) => (
              <button key={c} className={`swatch ${colour === c && !stamp ? 'swatch-on' : ''}`} style={{ background: c }} onClick={() => (setColour(c), setStamp(null))} aria-label={`Colour ${c}`} />
            ))}
          </div>
          <canvas ref={canvas} className="draw-canvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          <div className="palette" role="toolbar" aria-label="Tools">
            {SIZES.map((s) => (
              <button key={s} className={`tool ${size === s ? 'tool-on' : ''}`} onClick={() => setSize(s)} aria-label={`Brush size ${s}`}>
                <span className="brush-dot" style={{ width: s, height: s }} />
              </button>
            ))}
            {STAMPS.map((s) => (
              <button key={s} className={`tool ${stamp === s ? 'tool-on' : ''}`} onClick={() => setStamp(stamp === s ? null : s)} aria-label={`Stamp ${s}`}>
                <Pic e={s} />
              </button>
            ))}
            <button className="tool" onClick={clear} aria-label="Clear page">🧽</button>
            <button className="tool" onClick={save} aria-label="Save picture">💾</button>
            <button className="tool" onClick={() => setShowGallery(true)} aria-label="My gallery">🖼️</button>
          </div>
        </div>
      )}
    </GameFrame>
  )
}

/** Random tracing kind for session steps, suited to the child. */
export function sessionTraceKind(stage: number, age: number): TraceShape['kind'] {
  if (age === 3) return sample(['pattern', 'picture'] as const, 1)[0]
  if (stage === 0) return sample(['pattern', 'picture', 'digit'] as const, 1)[0]
  return sample(['letter', 'digit', 'picture'] as const, 1)[0]
}
