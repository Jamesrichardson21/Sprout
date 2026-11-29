// Every data-driven line the app can speak, for pre-recording.
// Fixed sentences written in the code are harvested separately by
// tools/export-lines.ts, which scans the source for string literals.
// Anything missed still plays: the player falls back to word-by-word clips,
// then to the device voice.

import { SOUNDS, TRICKY_WORDS } from '../data/sounds'
import { SHAPE_FACTS } from '../data/shapes'
import { PICTURES, RHYME_FAMILIES, SAFARI, spokenNoise } from '../data/pictures'
import { BLEND_WORDS } from '../data/words'
import { ALL_SHAPES } from '../data/tracing'
import { PRAISE, SHORT_PRAISE, TRY_AGAIN } from '../lib/random'
import { NUMBER_WORDS } from './norm'

/** Shape descriptions exactly as Mark Makers says them. */
export function describeShape(kind: string, label: string): string {
  if (kind === 'digit') return `the number ${NUMBER_WORDS[Number(label)]}`
  if (kind === 'letter') return `the letter ${label}`
  if (kind === 'picture') return `the ${label}`
  return `the ${label.toLowerCase()}`
}

export const WORLD_TITLES = ['Sound Garden', 'Number Town', 'Mark Makers', 'Wiggle Room', 'Feelings Forest', 'Story Tree', 'Wonder Lab', 'Make Studio']
export const FEELING_IDS = ['happy', 'sad', 'cross', 'scared', 'surprised', 'tired']
export const DOT_SHAPE_LABELS = ['star', 'heart', 'house', 'fish', 'balloon']

/** The speakable part of a sound card action ("Rub your tummy: mmm!" -> "Rub your tummy"). */
export function spokenAction(action: string): string {
  return action.split(':')[0]
}

export function dataLines(): string[] {
  const out: string[] = []
  const add = (...t: string[]) => out.push(...t)

  add(...PRAISE, ...SHORT_PRAISE, ...TRY_AGAIN, 'Which plate has more?', 'Which plate has fewer?')
  for (let n = 0; n <= 20; n++) {
    const w = NUMBER_WORDS[n]
    add(w, `${w}!`, `Find ${w}`, `Find number ${n}.`, `It's ${w}.`, `Tap ${w}.`)
  }
  for (let a = 1; a <= 10; a++)
    for (let b = 1; b < a; b++) add(`${NUMBER_WORDS[a]} is more than ${NUMBER_WORDS[b]}.`)
  for (let have = 1; have <= 9; have++) add(`This tower has ${NUMBER_WORDS[have]}.`)
  for (let total = 2; total <= 10; total++) {
    add(`How many more to make ${NUMBER_WORDS[total]}?`)
    for (let a = 1; a < total; a++) add(`${NUMBER_WORDS[a]} and ${NUMBER_WORDS[total - a]} make ${NUMBER_WORDS[total]}`)
  }
  for (const s of SOUNDS) add(s.keyword, `as in ${s.keyword}`, spokenAction(s.action))
  for (const p of PICTURES) add(p.word)
  for (const w of BLEND_WORDS) add(w.word)
  for (const fam of RHYME_FAMILIES) for (const c of fam) add(c.word)
  for (const s of SAFARI) {
    const n = spokenNoise(s)
    add(s.thing, `Who says ${n}?`, `The ${s.thing} says ${n}!`, n)
  }
  for (const f of FEELING_IDS) add(`Which face is ${f}?`, `That face looks ${f}. It's OK to feel ${f}.`)
  for (const t of WORLD_TITLES) add(`${t} is coming soon!`, `${t}. Pick a game!`)
  for (const s of ALL_SHAPES) {
    add(`Let's trace ${describeShape(s.kind, s.label)}.`)
    if (s.kind === 'picture') add(`You drew a ${s.label}!`)
  }
  for (const l of DOT_SHAPE_LABELS) add(`It's a ${l}!`)
  // Tricky Word Tower
  for (const w of Object.values(TRICKY_WORDS).flat()) add(w, `Find the word ${w}.`)
  // Shape Detective
  for (const s of SHAPE_FACTS) {
    add(`Tap the ${s.name}.`, `It's a ${s.name}!`)
    if (s.property) add(`Which shape ${s.property}?`)
  }
  // Number Line Hop
  for (let n = 0; n <= 20; n++) {
    const w = NUMBER_WORDS[n]
    add(`Bunny is on ${w}.`, `What comes after ${w}?`, `What is one more than ${w}?`, `What comes before ${w}?`, `What is one less than ${w}?`)
  }
  for (let k = 1; k <= 5; k++) add(`Hop ${NUMBER_WORDS[k]} more. Where will bunny land?`)
  return out
}
