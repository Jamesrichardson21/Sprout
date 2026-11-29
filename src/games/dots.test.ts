import { describe, expect, it } from 'vitest'
import { sampleDots } from './mark'
import { arc, join, line } from '../data/tracing'

describe('dot-to-dot', () => {
  it('never puts two dots on top of each other, even at a heart dip', () => {
    const heart = join(arc(35, 38, 15, 15, 160, 360), arc(65, 38, 15, 15, 180, 380), line([79.1, 43], [50, 85]), line([50, 85], [20.9, 43]))
    for (const n of [6, 10, 15]) {
      const dots = sampleDots(heart, n)
      expect(dots.length).toBeGreaterThanOrEqual(n - 2)
      for (let i = 0; i < dots.length; i++)
        for (let j = i + 1; j < dots.length; j++) expect(Math.hypot(dots[i][0] - dots[j][0], dots[i][1] - dots[j][1])).toBeGreaterThanOrEqual(10)
    }
  })
})
