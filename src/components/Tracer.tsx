import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Pt, TraceShape } from '../data/tracing'
import { advance, dist, headingAt, resample, toleranceFor, type TraceProgress } from '../lib/trace'
import { playSfx, say } from '../lib/speech'

interface Props {
  shape: TraceShape
  age: number
  /** 0 = demo + thick track + arrows, 1 = track + arrows, 2 = dotted outline, 3 = start dot only */
  support: 0 | 1 | 2 | 3
  leftHanded: boolean
  reducedMotion: boolean
  onComplete: (stats: { offTrack: number }) => void
}

const START: TraceProgress = { index: 0, offTrack: false, done: false }

/** Finger/stylus tracing over a shape, stroke by stroke, with fading support and no fail state. */
export function Tracer({ shape, age, support, leftHanded, reducedMotion, onComplete }: Props) {
  const strokes = useMemo(() => shape.strokes.map((s) => resample(s)), [shape])
  const tol = toleranceFor(age, support)
  const [strokeIdx, setStrokeIdx] = useState(0)
  const [prog, setProgState] = useState<TraceProgress>(START)
  const progRef = useRef<TraceProgress>(START)
  const setProg = (v: TraceProgress) => {
    progRef.current = v
    setProgState(v)
  }
  const [ink, setInk] = useState<Pt[][]>([])
  const [demo, setDemo] = useState<number | null>(null)
  const tracing = useRef(false)
  const offTrackCount = useRef(0)
  const lastCue = useRef(0)
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    setStrokeIdx(0)
    progRef.current = START
    setProgState(START)
    setInk([])
    offTrackCount.current = 0
  }, [shape])

  // Demonstration: a hand runs along the stroke before the child traces it.
  useEffect(() => {
    if (support > 0 || reducedMotion) return
    const pts = strokes[strokeIdx]
    if (!pts || pts.length < 3) return
    let raf = 0
    const t0 = performance.now()
    const dur = Math.min(2600, 500 + pts.length * 25)
    const step = (t: number) => {
      const k = (t - t0) / dur
      if (k >= 1) {
        setDemo(null)
        return
      }
      setDemo(Math.floor(k * (pts.length - 1)))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [strokeIdx, strokes, support, reducedMotion])

  const pts = strokes[strokeIdx] ?? []

  const toPt = (e: PointerEvent): Pt => {
    const r = svg.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]
  }

  const cue = (text: string) => {
    const now = Date.now()
    if (now - lastCue.current > 2500) {
      lastCue.current = now
      void say(text)
    }
  }

  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (!pts.length) return
    const f = toPt(e)
    const resume = pts[progRef.current.index]
    if (dist(f, resume) <= tol * 1.4) {
      tracing.current = true
      svg.current?.setPointerCapture(e.pointerId)
      setDemo(null)
      setInk((k) => [...k, [f]])
      move(e)
    } else {
      cue(progRef.current.index === 0 ? 'Start at the green dot.' : 'Carry on from the green dot.')
    }
  }

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!tracing.current) return
    const f = toPt(e)
    const cur = progRef.current
    if (cur.done) return
    const next = advance(pts, cur, f, tol)
    if (next.offTrack && !cur.offTrack) {
      offTrackCount.current += 1
      cue('Back onto the track.')
    }
    if (!next.offTrack) setInk((k) => (k.length ? [...k.slice(0, -1), [...k[k.length - 1], f]] : [[f]]))
    setProg(next)
    if (next.done) {
      tracing.current = false
      void playSfx('ding', 1 + strokeIdx * 0.12)
      if (strokeIdx + 1 < strokes.length) {
        setStrokeIdx(strokeIdx + 1)
        setProg(START)
      } else {
        setStrokeIdx(strokes.length)
        onComplete({ offTrack: offTrackCount.current })
      }
    }
  }

  const up = () => {
    tracing.current = false
  }

  const path = (p: Pt[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const finished = strokeIdx >= strokes.length
  const arrows = support <= 1 && !finished && pts.length > 8 ? [0.2, 0.45, 0.7].map((k) => Math.floor(k * (pts.length - 1))).filter((i) => i >= prog.index) : []
  const startPt = finished ? null : pts[prog.index]
  const endPt = finished ? null : pts[pts.length - 1]

  return (
    <svg
      ref={svg}
      className="tracer"
      viewBox="0 0 100 100"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="img"
      aria-label={`Trace ${shape.label}`}
    >
      {/* guide tracks */}
      {strokes.map((s, i) => {
        const done = i < strokeIdx
        if (done) return <path key={i} d={path(s)} className="trace-done" />
        if (support === 3 && !finished) return null
        return <path key={i} d={path(s)} className={support === 2 ? 'trace-dotted' : 'trace-track'} style={{ strokeWidth: support === 2 ? 1.6 : tol * 1.3 }} />
      })}
      {/* filled progress on the current stroke */}
      {!finished && prog.index > 0 && <path d={path(pts.slice(0, prog.index + 1))} className="trace-fill" style={{ strokeWidth: support === 2 || support === 3 ? 5 : tol * 1.1 }} />}
      {/* child's ink */}
      {ink.map((s, i) => (
        <path key={`ink${i}`} d={path(s)} className="trace-ink" />
      ))}
      {arrows.map((i) => (
        <text key={`a${i}`} x={pts[i][0]} y={pts[i][1]} className="trace-arrow" transform={`rotate(${headingAt(pts, i)} ${pts[i][0]} ${pts[i][1]})`} dy="2.4" textAnchor="middle">
          ➜
        </text>
      ))}
      {support === 0 && !finished && strokes.length > 1 && strokes.map((s, i) => (i >= strokeIdx ? <text key={`n${i}`} x={s[0][0] + 4} y={s[0][1] - 4} className="trace-num">{i + 1}</text> : null))}
      {endPt && support <= 1 && <text x={endPt[0]} y={endPt[1]} dy="3" textAnchor="middle" className="trace-star">⭐</text>}
      {startPt && <circle cx={startPt[0]} cy={startPt[1]} r={4.5} className="trace-start" />}
      {demo !== null && pts[demo] && (
        <text x={pts[demo][0]} y={pts[demo][1]} className={`trace-hand ${leftHanded ? 'trace-hand-left' : ''}`} dx="-2" dy="9">
          👆
        </text>
      )}
    </svg>
  )
}
