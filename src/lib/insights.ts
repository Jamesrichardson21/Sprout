// Turns a child's raw answers into things a grown-up can act on:
// areas to work on, mixed-up sounds, what is going well, and weekly trends.

import { cardState, localDate, KNOWN_AT, type CardState, type SkillState } from './learner'
import { skillInfo, type SkillInfo } from './skills'
import { SOUND_BY_ID } from '../data/sounds'
import type { Profile } from './profile'

export interface SkillStat {
  id: string
  info: SkillInfo
  state: CardState
  attempts: number
  /** share right across the most recent answers (0..1) */
  recentAccuracy: number
  recentCount: number
  recentRight: number
  lastSeen: number
}

export interface MixUp {
  key: string
  a: string
  b: string
  count: number
}

export interface DayStat {
  date: string
  minutes: number
  answers: number
  correct: number
}

export interface Insights {
  needsWork: SkillStat[]
  mixUps: MixUp[]
  strengths: SkillStat[]
  week: { answers: number; accuracy: number | null; minutes: number; daysPlayed: number; prevAccuracy: number | null }
  days: DayStat[]
}

/** Recent answers needed before we judge a skill. */
export const MIN_EVIDENCE = 4
/** Below this share right recently, a skill is flagged. */
export const STRUGGLE_BELOW = 0.6

export function skillStat(id: string, s: SkillState): SkillStat | null {
  const info = skillInfo(id)
  if (!info) return null
  const recent = s.recent ?? []
  const recentRight = recent.filter((r) => r === 1).length
  return {
    id,
    info,
    state: cardState(s),
    attempts: s.attempts,
    recentAccuracy: recent.length ? recent.reduce((t, r) => t + r, 0) / recent.length : s.attempts ? s.correct / s.attempts : 0,
    recentCount: recent.length,
    recentRight,
    lastSeen: s.lastSeen,
  }
}

/** A skill needs work when recent answers are mostly wrong, or it has stalled. */
export function needsWork(st: SkillStat, s: SkillState): boolean {
  if (st.recentCount >= MIN_EVIDENCE && st.recentAccuracy < STRUGGLE_BELOW) return true
  return s.attempts >= 12 && s.score < KNOWN_AT
}

export function analyse(p: Profile, now = Date.now()): Insights {
  const stats: { st: SkillStat; s: SkillState }[] = []
  for (const [id, s] of Object.entries(p.skills)) {
    const st = skillStat(id, s)
    if (st) stats.push({ st, s })
  }

  const needs = stats
    .filter(({ st, s }) => needsWork(st, s))
    .map(({ st }) => st)
    .sort((x, y) => x.recentAccuracy - y.recentAccuracy || y.attempts - x.attempts)

  const strengths = stats
    .map(({ st }) => st)
    .filter((st) => st.state === 'mastered' || (st.state === 'known' && st.recentCount >= 3 && st.recentAccuracy >= 0.8))
    .sort((x, y) => y.lastSeen - x.lastSeen)

  const mixUps = Object.entries(p.confusions ?? {})
    .filter(([key, count]) => count >= 2 && key.split('|').every((id) => SOUND_BY_ID[id]))
    .map(([key, count]) => {
      const [a, b] = key.split('|')
      return { key, a, b, count }
    })
    .sort((x, y) => y.count - x.count)

  const days: DayStat[] = Array.from({ length: 14 }, (_, i) => {
    const date = localDate(now - (13 - i) * 864e5)
    const d = p.daily?.[date]
    return { date, minutes: p.usage[date] ?? 0, answers: d?.answers ?? 0, correct: d?.correct ?? 0 }
  })
  const sum = (list: DayStat[]) => list.reduce((t, d) => ({ answers: t.answers + d.answers, correct: t.correct + d.correct, minutes: t.minutes + d.minutes }), { answers: 0, correct: 0, minutes: 0 })
  const thisWeek = sum(days.slice(7))
  const lastWeek = sum(days.slice(0, 7))

  return {
    needsWork: needs.slice(0, 6),
    mixUps: mixUps.slice(0, 4),
    strengths: strengths.slice(0, 8),
    days,
    week: {
      answers: thisWeek.answers,
      accuracy: thisWeek.answers ? thisWeek.correct / thisWeek.answers : null,
      prevAccuracy: lastWeek.answers >= 10 ? lastWeek.correct / lastWeek.answers : null,
      minutes: thisWeek.minutes,
      daysPlayed: days.slice(7).filter((d) => d.minutes > 0 || d.answers > 0).length,
    },
  }
}
