import { describe, expect, it } from 'vitest'
import { cardState, isDue, isMastered, optionCount, recordAnswer, supportLevel, type SkillState } from './learner'

const DAY = 864e5
const t0 = new Date('2026-11-02T10:00:00').getTime()

function answers(list: [boolean, string, number][], hinted = false): SkillState | undefined {
  let s: SkillState | undefined
  for (const [correct, game, at] of list) s = recordAnswer(s, { correct, hinted, game, now: at })
  return s
}

describe('learner model', () => {
  it('starts new, moves to learning, then known', () => {
    expect(cardState(undefined)).toBe('new')
    const one = answers([[true, 'a', t0]])
    expect(cardState(one)).toBe('learning')
    const three = answers([[true, 'a', t0], [true, 'a', t0 + 1], [true, 'a', t0 + 2]])
    expect(cardState(three)).toBe('known')
  })

  it('needs two days and two games before mastery', () => {
    const sameDaySameGame = answers(Array.from({ length: 8 }, (_, i) => [true, 'a', t0 + i] as [boolean, string, number]))
    expect(isMastered(sameDaySameGame)).toBe(false)
    const twoDaysOneGame = answers([...Array.from({ length: 4 }, (_, i) => [true, 'a', t0 + i] as [boolean, string, number]), ...Array.from({ length: 4 }, (_, i) => [true, 'a', t0 + DAY + i] as [boolean, string, number])])
    expect(isMastered(twoDaysOneGame)).toBe(false)
    const ok = answers([[true, 'a', t0], [true, 'b', t0 + 1], [true, 'a', t0 + 2], [true, 'b', t0 + DAY], [true, 'a', t0 + DAY + 1], [true, 'b', t0 + DAY + 2]])
    expect(isMastered(ok)).toBe(true)
    expect(cardState(ok)).toBe('mastered')
  })

  it('hinted answers count for less and do not add mastery evidence', () => {
    const hinted = answers([[true, 'a', t0], [true, 'b', t0 + DAY]], true)!
    expect(hinted.days).toHaveLength(0)
    expect(hinted.score).toBeLessThan(answers([[true, 'a', t0], [true, 'b', t0 + DAY]])!.score)
  })

  it('schedules spaced review at 1, 3, 7 and 14 days and resets on a miss', () => {
    let s = recordAnswer(undefined, { correct: true, hinted: false, game: 'a', now: t0 })
    expect(s.nextReview).toBe(t0 + DAY)
    expect(isDue(s, t0 + DAY - 1)).toBe(false)
    expect(isDue(s, t0 + DAY)).toBe(true)
    s = recordAnswer(s, { correct: true, hinted: false, game: 'a', now: t0 + DAY })
    expect(s.nextReview).toBe(t0 + DAY + 3 * DAY)
    s = recordAnswer(s, { correct: true, hinted: false, game: 'a', now: t0 + 4 * DAY })
    expect(s.nextReview).toBe(t0 + 4 * DAY + 7 * DAY)
    s = recordAnswer(s, { correct: false, hinted: false, game: 'a', now: t0 + 11 * DAY })
    expect(s.intervalIdx).toBe(0)
    expect(isDue(s, t0 + 11 * DAY)).toBe(true)
  })

  it('shows more options for older and stronger children', () => {
    expect(optionCount(3, 0)).toBe(2)
    expect(optionCount(4, 0)).toBe(3)
    expect(optionCount(5, 0)).toBe(4)
    expect(optionCount(5, 0.9)).toBe(5)
  })

  it('fades tracing support as skill grows', () => {
    expect(supportLevel(undefined)).toBe(0)
    const strong = answers(Array.from({ length: 10 }, (_, i) => [true, 'a', t0 + i] as [boolean, string, number]))
    expect(supportLevel(strong)).toBe(3)
  })
})
