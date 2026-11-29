import { describe, expect, it } from 'vitest'
import { advance, resample, type TraceProgress } from './trace'

const start: TraceProgress = { index: 0, offTrack: false, done: false }

describe('tracing engine', () => {
  const pts = resample([[10, 50], [90, 50]], 2)

  it('resamples evenly', () => {
    expect(pts.length).toBe(41)
    expect(pts.at(-1)).toEqual([90, 50])
  })

  it('completes when the finger follows the path start to end', () => {
    let p = start
    for (let x = 10; x <= 90; x += 3) p = advance(pts, p, [x, 51], 8)
    p = advance(pts, p, [90, 50], 8)
    expect(p.done).toBe(true)
  })

  it('does nothing if the child starts at the wrong end', () => {
    const p = advance(pts, start, [90, 50], 8)
    expect(p.index).toBe(0)
    expect(p.done).toBe(false)
  })

  it('pauses (never fails) when the finger leaves the track', () => {
    let p = start
    for (let x = 10; x <= 40; x += 3) p = advance(pts, p, [x, 50], 8)
    const before = p.index
    p = advance(pts, p, [45, 90], 8)
    expect(p.offTrack).toBe(true)
    expect(p.index).toBe(before)
    for (let x = 40; x <= 90; x += 3) p = advance(pts, p, [x, 50], 8)
    p = advance(pts, p, [90, 50], 8)
    expect(p.done).toBe(true)
  })

  it('cannot skip ahead by jumping along the path', () => {
    let p = advance(pts, start, [10, 50], 8)
    p = advance(pts, p, [70, 50], 8)
    expect(p.index).toBeLessThan(10)
  })
})
