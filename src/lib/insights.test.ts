import { describe, expect, it } from 'vitest'
import { analyse } from './insights'
import { localDate, recordAnswer, type SkillState } from './learner'
import { newProfile, type Profile } from './profile'
import { skillInfo } from './skills'
import { buildPractice, buildSession } from '../screens/Session'

const t0 = new Date('2026-11-20T10:00:00').getTime()
const look = { colour: '#6cc04a', eyes: 2 as const, horns: false, mouth: 'smile' as const }

function play(results: (0 | 0.5 | 1)[], game = 'g'): SkillState {
  let s: SkillState | undefined
  results.forEach((r, i) => {
    s = recordAnswer(s, { correct: r > 0, hinted: r === 0.5, game: i % 2 ? `${game}2` : game, now: t0 + i * 864e5 })
  })
  return s!
}

function child(skills: Record<string, SkillState>, extra: Partial<Profile> = {}): Profile {
  return { ...newProfile('Mia', 4, look), skills, ...extra }
}

describe('insights', () => {
  it('flags a skill the child keeps getting wrong, with a plain-English label and tip', () => {
    const p = child({ 'sound:d': play([1, 0, 0, 1, 0, 0]), 'sound:s': play([1, 1, 1, 1, 1, 1]) })
    const ins = analyse(p, t0 + 10 * 864e5)
    expect(ins.needsWork.map((s) => s.id)).toEqual(['sound:d'])
    expect(ins.needsWork[0].info.label).toContain('as in dog')
    expect(ins.needsWork[0].recentRight).toBe(2)
    expect(ins.needsWork[0].info.tip.length).toBeGreaterThan(20)
  })

  it('waits for enough evidence before flagging', () => {
    const p = child({ 'math:count': play([0, 0, 0]) })
    expect(analyse(p).needsWork).toHaveLength(0)
  })

  it('counts answers given with help as half right', () => {
    const p = child({ 'math:bonds': play([0.5, 0.5, 0.5, 0.5, 0.5, 0.5]) })
    expect(analyse(p).needsWork.map((s) => s.id)).toEqual(['math:bonds'])
  })

  it('lists strengths and mixed-up sound pairs', () => {
    const p = child({ 'sound:s': play([1, 1, 1, 1, 1, 1, 1]) }, { confusions: { 'b|d': 4, 'm|n': 1 } })
    const ins = analyse(p)
    expect(ins.strengths.map((s) => s.id)).toContain('sound:s')
    expect(ins.mixUps.map((m) => m.key)).toEqual(['b|d'])
  })

  it('summarises the week and compares with the week before', () => {
    const now = t0
    const day = (n: number) => localDate(now - n * 864e5)
    const daily: Profile['daily'] = {}
    daily[day(1)] = { answers: 20, correct: 16 }
    daily[day(9)] = { answers: 20, correct: 10 }
    const ins = analyse(child({}, { daily, usage: { [day(1)]: 12 } }), now)
    expect(ins.week.answers).toBe(20)
    expect(ins.week.accuracy).toBeCloseTo(0.8)
    expect(ins.week.prevAccuracy).toBeCloseTo(0.5)
    expect(ins.days).toHaveLength(14)
  })

  it('has a label, tip and practice for every tracked skill type', () => {
    for (const id of ['tunein:safari', 'tunein:rhyme', 'tunein:oralblend', 'read:blend', 'math:count', 'math:subitise', 'math:compare', 'math:numeral', 'math:bonds', 'math:pattern', 'motor:fireflies', 'motor:dots', 'feel:faces', 'sound:sh', 'trace:letter-a', 'trace:digit-7', 'trace:picture-house']) {
      const info = skillInfo(id)
      expect(info, id).toBeDefined()
      expect(info!.practice(child({})).length, id).toBeGreaterThan(0)
    }
  })

  it("adds a grown-up's focus area to Today's Path and builds a practice session", () => {
    const p = child({}, { focus: ['math:bonds'] })
    expect(buildSession(p).some((s) => s.kind === 'game' && s.gameId === 'number-bonds')).toBe(true)
    const plan = buildPractice(p, ['mix:b|d', 'trace:letter-a'])
    expect(plan[0]).toEqual({ kind: 'hello', practice: true })
    expect(plan.some((s) => s.kind === 'game' && s.gameId === 'sound-to-letter' && s.focus === 'b|d')).toBe(true)
    expect(plan.some((s) => s.kind === 'trace' && s.focus === 'letter-a')).toBe(true)
    expect(plan.at(-1)!.kind).toBe('bye')
  })
})
