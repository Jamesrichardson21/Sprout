// Tracing engine maths: resample strokes and advance progress as the child's
// finger follows the path. No fail state: going off the track just pauses
// progress until the finger comes back.

import type { Pt, Stroke } from '../data/tracing'

export function dist(a: Pt, b: Pt): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

/** Evenly spaced points along a polyline (about every `spacing` units). */
export function resample(stroke: Stroke, spacing = 2.5): Pt[] {
  if (stroke.length === 0) return []
  const out: Pt[] = [stroke[0]]
  for (let i = 1; i < stroke.length; i++) {
    const a = stroke[i - 1]
    const b = stroke[i]
    const d = dist(a, b)
    const n = Math.max(1, Math.ceil(d / spacing))
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  return out
}

export interface TraceProgress {
  /** index of the furthest resampled point reached */
  index: number
  offTrack: boolean
  done: boolean
}

/**
 * Advance along `points` given a new finger position.
 * The finger may run a few points ahead (forgiving) but must stay within
 * `tolerance` of the path. Starting far from the first point does nothing,
 * which teaches the correct start and direction.
 */
export function advance(points: Pt[], prog: TraceProgress, finger: Pt, tolerance: number, lookahead = 6): TraceProgress {
  if (prog.done || points.length === 0) return prog
  let best = -1
  const last = Math.min(points.length - 1, prog.index + lookahead)
  for (let i = prog.index; i <= last; i++) {
    if (dist(points[i], finger) <= tolerance) best = i
  }
  if (best === -1) {
    // Off the track only matters once tracing has begun.
    const nearAny = points.some((p) => dist(p, finger) <= tolerance * 1.6)
    return { ...prog, offTrack: prog.index > 0 && !nearAny }
  }
  const index = Math.max(prog.index, best)
  return { index, offTrack: false, done: index >= points.length - 1 - Math.floor(points.length * 0.04) }
}

/** Track width (in the 100-unit box) by age: generous at 3, tighter at 5. */
export function toleranceFor(age: number, support: number): number {
  const base = age <= 3 ? 13 : age === 4 ? 11 : 9
  return base - support * 0.8
}

/** Angle in degrees of the path at index i (for drawing direction arrows). */
export function headingAt(points: Pt[], i: number): number {
  const a = points[Math.max(0, i - 1)]
  const b = points[Math.min(points.length - 1, i + 1)]
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
}
