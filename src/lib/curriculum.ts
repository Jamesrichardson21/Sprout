// What a child can see right now: unlocked sounds, words and shapes, worked out
// from their profile and learner model.

import { SOUNDS, SOUND_BY_ID, MAX_SET, soundsInSet, type SoundCard } from '../data/sounds'
import { BLEND_WORDS, type BlendWord } from '../data/words'
import { PICTURES, picturesWithSound, type Picture } from '../data/pictures'
import { LETTERS, DIGITS, PATTERNS, PICTURE_SHAPES, letterShape, type TraceShape } from '../data/tracing'
import { cardState, isDue, isMastered, KNOWN_AT } from './learner'
import type { Profile } from './profile'

export const soundSkill = (id: string) => `sound:${id}`

/** The set the child is working on: the first set not yet known. */
export function currentSet(p: Profile): number {
  if (p.phonicsStage === 0) return 0
  const firstSet = p.phonicsStage >= 2 ? 6 : 1
  for (let set = 1; set <= MAX_SET; set++) {
    if (set < firstSet) continue
    const allKnown = soundsInSet(set).every((s) => (p.skills[soundSkill(s.id)]?.score ?? 0) >= KNOWN_AT)
    if (!allKnown) return set
  }
  return MAX_SET
}

/** Sounds the child may meet in games: every set up to and including the current one. */
export function unlockedSounds(p: Profile): SoundCard[] {
  const set = currentSet(p)
  if (set === 0) return []
  return SOUNDS.filter((s) => s.set <= set)
}

/** Sounds that make good picture-matching targets (they have pictures). */
export function matchableSounds(p: Profile): SoundCard[] {
  return unlockedSounds(p).filter((s) => picturesWithSound(s.id, s.position).length > 0)
}

/** The newest sound not yet known, for "Learn" steps and Sound of the Day. */
export function nextNewSound(p: Profile): SoundCard | undefined {
  const unlocked = unlockedSounds(p)
  return unlocked.find((s) => cardState(p.skills[soundSkill(s.id)]) !== 'known' && !isMastered(p.skills[soundSkill(s.id)])) ?? unlocked.at(-1)
}

export function dueSounds(p: Profile, now = Date.now()): SoundCard[] {
  return unlockedSounds(p).filter((s) => isDue(p.skills[soundSkill(s.id)], now))
}

export function unlockedWords(p: Profile): BlendWord[] {
  const ids = new Set(unlockedSounds(p).map((s) => s.id))
  return BLEND_WORDS.filter((w) => w.sounds.every((s) => ids.has(s)))
}

// Every game can be opened at any time. Before a child has learned enough
// sounds for a game, it plays with the first easy ones (s a t p i n m d)
// and simple words (sat, pin, map, dog, cat ...). Learning order and mastery
// still follow unlockedSounds().
const STARTER_SOUNDS = () => SOUNDS.filter((s) => s.set <= 2)
const STARTER_WORDS = () => BLEND_WORDS.filter((w) => w.sounds.every((id) => (SOUND_BY_ID[id]?.set ?? 99) <= 3))

/** Sounds to play with: the child's own, or the first sounds if they have fewer than 4. */
export function playSounds(p: Profile): SoundCard[] {
  const mine = unlockedSounds(p)
  return mine.length >= 4 ? mine : STARTER_SOUNDS()
}

/** Sounds to play with that have pictures. */
export function playMatchable(p: Profile): SoundCard[] {
  return playSounds(p).filter((s) => picturesWithSound(s.id, s.position).length > 0)
}

/** Words to read: the child's own, or simple starter words if they can read fewer than 3. */
export function playWords(p: Profile): BlendWord[] {
  const mine = unlockedWords(p)
  return mine.length >= 3 ? mine : STARTER_WORDS()
}

/** Pictures whose first sound is among the given ids (used as distractors). */
export function picturesStartingWith(ids: string[]): Picture[] {
  const set = new Set(ids)
  return PICTURES.filter((x) => Object.entries(x.sounds).some(([id, pos]) => pos === 'start' && set.has(id)))
}

/** Maths range by age: count to 5 at 3, to 10 at 4, to 20 at 5. */
export function numberRange(p: Profile): number {
  return p.age === 3 ? 5 : p.age === 4 ? 10 : 20
}

/** Tracing items suited to the child's age and phonics stage. */
export function traceItems(p: Profile, kind: TraceShape['kind']): TraceShape[] {
  if (kind === 'pattern') return PATTERNS.filter((s) => s.level <= p.age - 2)
  if (kind === 'picture') return PICTURE_SHAPES.filter((s) => s.level <= p.age - 2)
  if (kind === 'digit') {
    const max = p.age === 3 ? 3 : 9
    return DIGITS.filter((d) => Number(d.label) <= max && d.label !== '0').concat(p.age >= 4 ? DIGITS.filter((d) => d.label === '0') : [])
  }
  // Letters: the child's unlocked single-letter sounds, else their name's first letter.
  const fromSounds = playSounds(p)
    .map((s) => letterShape(s.grapheme))
    .filter((x): x is TraceShape => !!x)
  if (fromSounds.length) return dedupe(fromSounds)
  const first = letterShape(p.name.trim().charAt(0).toLowerCase())
  return first ? [first] : LETTERS.filter((l) => l.level === 1)
}

function dedupe(items: TraceShape[]): TraceShape[] {
  const seen = new Set<string>()
  return items.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)))
}

/** Sound ids that sound the same as `id` (c, k and ck all say /k/). */
export function soundsLike(id: string): string[] {
  const tts = SOUNDS.find((s) => s.id === id)?.tts
  return SOUNDS.filter((s) => s.tts === tts).map((s) => s.id)
}

/**
 * Choose what to practise: due-for-review items first, then the weakest,
 * with a little randomness so rounds don't repeat.
 */
export function pickPractice<T>(items: T[], skillOf: (t: T) => string, p: Profile, avoid?: T): T | undefined {
  if (items.length === 0) return undefined
  const now = Date.now()
  const pool = items.length > 1 && avoid !== undefined ? items.filter((i) => i !== avoid) : items
  const due = pool.filter((i) => isDue(p.skills[skillOf(i)], now))
  if (due.length && Math.random() < 0.5) return due[Math.floor(Math.random() * due.length)]
  const ranked = [...pool].sort((a, b) => (p.skills[skillOf(a)]?.score ?? 0) - (p.skills[skillOf(b)]?.score ?? 0))
  const weakest = ranked.slice(0, Math.min(3, ranked.length))
  return weakest[Math.floor(Math.random() * weakest.length)]
}

/** Stage 0 graduates to Stage 1 once listening, rhyme and oral blending are known. */
export function readyForStage1(p: Profile): boolean {
  return ['tunein:safari', 'tunein:rhyme', 'tunein:oralblend'].every((k) => (p.skills[k]?.score ?? 0) >= KNOWN_AT)
}
