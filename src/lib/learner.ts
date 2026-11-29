// Learner model: per-skill mastery, spaced review and difficulty.
// Pure functions only, so it is easy to test and to move server-side later.

export interface SkillState {
  /** 0..1 running estimate of how well the child knows this skill */
  score: number
  attempts: number
  correct: number
  lastSeen: number
  nextReview: number
  intervalIdx: number
  /** local dates (YYYY-MM-DD) with an unaided correct answer */
  days: string[]
  /** games in which the child answered correctly unaided */
  games: string[]
  /** last 10 results, newest last: 1 = right, 0.5 = right with help, 0 = not yet */
  recent?: number[]
}

export const RECENT_WINDOW = 10

export interface Answer {
  correct: boolean
  /** true when scaffolding was used before the correct answer */
  hinted: boolean
  game: string
  now: number
}

export type CardState = 'new' | 'learning' | 'known' | 'mastered'

const DAY = 24 * 60 * 60 * 1000
/** Spaced review intervals from the spec: 1, 3, 7 and 14 days. */
export const REVIEW_DAYS = [1, 3, 7, 14]
const ALPHA = 0.3
export const KNOWN_AT = 0.6
export const MASTERED_AT = 0.75

export function emptySkill(): SkillState {
  return { score: 0, attempts: 0, correct: 0, lastSeen: 0, nextReview: 0, intervalIdx: 0, days: [], games: [] }
}

export function localDate(ts: number): string {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function recordAnswer(prev: SkillState | undefined, a: Answer): SkillState {
  const s = prev ? { ...prev, days: [...prev.days], games: [...prev.games] } : emptySkill()
  const target = a.correct ? (a.hinted ? 0.5 : 1) : 0
  s.score = clamp(s.score + ALPHA * (target - s.score))
  s.attempts += 1
  if (a.correct) s.correct += 1
  s.recent = [...(prev?.recent ?? []), a.correct ? (a.hinted ? 0.5 : 1) : 0].slice(-RECENT_WINDOW)
  const wasDue = s.nextReview <= a.now
  s.lastSeen = a.now

  if (a.correct && !a.hinted) {
    const day = localDate(a.now)
    if (!s.days.includes(day)) s.days.push(day)
    if (!s.games.includes(a.game)) s.games.push(a.game)
    if (wasDue && s.attempts > 1) s.intervalIdx = Math.min(s.intervalIdx + 1, REVIEW_DAYS.length - 1)
    s.nextReview = a.now + REVIEW_DAYS[s.intervalIdx] * DAY
  } else if (!a.correct) {
    s.intervalIdx = 0
    s.nextReview = a.now
  }
  return s
}

/** Mastered = strong score, shown on two separate days, in two different games. */
export function isMastered(s: SkillState | undefined): boolean {
  return !!s && s.score >= MASTERED_AT && s.days.length >= 2 && s.games.length >= 2
}

export function cardState(s: SkillState | undefined): CardState {
  if (!s || s.attempts === 0) return 'new'
  if (isMastered(s)) return 'mastered'
  if (s.score >= KNOWN_AT) return 'known'
  return 'learning'
}

export function isDue(s: SkillState | undefined, now: number): boolean {
  return !!s && s.attempts > 0 && s.nextReview <= now
}

/** How many answer options to show: 2-3 at age 3, up to 4-5 at age 5. */
export function optionCount(age: number, score: number): number {
  const base = age <= 3 ? 2 : age === 4 ? 3 : 4
  return base + (score >= 0.8 ? 1 : 0)
}

/** Tracing support fades over four levels as the child gets better. */
export function supportLevel(s: SkillState | undefined): 0 | 1 | 2 | 3 {
  const score = s?.score ?? 0
  if (score < 0.35) return 0
  if (score < 0.6) return 1
  if (score < 0.8) return 2
  return 3
}

function clamp(v: number): number {
  return Math.max(0, Math.min(1, v))
}
