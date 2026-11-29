// Plain-English names, practice games and at-home ideas for every skill the
// app tracks, so the grown-ups area can explain progress and suggest help.

import { SOUND_BY_ID } from '../data/sounds'
import { SHAPE_BY_ID, type TraceShape } from '../data/tracing'
import type { Profile } from './profile'

export type Area = 'Phonics' | 'Listening' | 'Reading' | 'Maths' | 'Writing and drawing' | 'Coordination' | 'Feelings'

export type PracticeStep =
  | { kind: 'game'; gameId: string; rounds: number; focus?: string }
  | { kind: 'trace'; traceKind: TraceShape['kind']; rounds: number; focus?: string }

export interface SkillInfo {
  id: string
  label: string
  area: Area
  /** what to do on screen to practise it */
  practice: (p: Profile) => PracticeStep[]
  /** an off-screen idea for the grown-up */
  tip: string
}

const game = (gameId: string, rounds = 4, focus?: string): PracticeStep => ({ kind: 'game', gameId, rounds, focus })

const FIXED: Record<string, Omit<SkillInfo, 'id'>> = {
  'tunein:safari': {
    label: 'Listening to everyday sounds',
    area: 'Listening',
    practice: () => [game('safari', 5)],
    tip: 'Go on a listening walk. Stop, close your eyes and name three sounds you can hear.',
  },
  'tunein:rhyme': {
    label: 'Hearing rhymes',
    area: 'Listening',
    practice: () => [game('rhyme-pairs')],
    tip: 'Read rhyming books and pause before the rhyme so your child fills it in. Make up silly rhymes: cat, hat, zat!',
  },
  'tunein:oralblend': {
    label: 'Blending spoken sounds (robot talk)',
    area: 'Listening',
    practice: () => [game('robot-talk', 5)],
    tip: 'Talk like a robot at home: "Where is your h-a-t?" Let your child work out the word and find it.',
  },
  'read:blend': {
    label: 'Blending sounds to read words',
    area: 'Reading',
    practice: () => [game('robot-talk', 3), game('sound-train', 4)],
    tip: 'Write a three-letter word. Point to each letter and say its sound, then sweep your finger under it and say the sounds faster until the word pops out.',
  },
  'math:count': {
    label: 'Counting objects',
    area: 'Maths',
    practice: () => [game('count-critters', 4)],
    tip: 'Count real things together, touching each one as you say the number: stairs, grapes, toy cars. Then ask "How many?"',
  },
  'math:subitise': {
    label: 'Seeing small amounts without counting',
    area: 'Maths',
    practice: () => [game('flash-peek', 6)],
    tip: 'Play with dice and dominoes. Show a dot pattern for a second and ask how many, without counting.',
  },
  'math:compare': {
    label: 'More and fewer',
    area: 'Maths',
    practice: () => [game('more-or-fewer', 5)],
    tip: 'Share snacks unevenly and ask who has more. Line them up in pairs to check.',
  },
  'math:numeral': {
    label: 'Matching numbers to amounts',
    area: 'Maths',
    practice: () => [game('numeral-match', 5)],
    tip: 'Spot numbers on doors, buses and clocks, and show that many fingers.',
  },
  'math:bonds': {
    label: 'Number bonds (parts of a number)',
    area: 'Maths',
    practice: () => [game('number-bonds', 5)],
    tip: 'Hide some of five toys under a cup: "Two are out. How many are hiding?"',
  },
  'math:pattern': {
    label: 'Spotting and continuing patterns',
    area: 'Maths',
    practice: () => [game('pattern-train', 5)],
    tip: 'Make patterns with pasta, bricks or claps: clap, stamp, clap, stamp. What comes next?',
  },
  'motor:fireflies': {
    label: 'Hand-eye coordination',
    area: 'Coordination',
    practice: () => [game('fireflies', 1)],
    tip: 'Roll and catch a ball, pop bubbles and thread big beads.',
  },
  'motor:dots': {
    label: 'Pencil control (dot-to-dot)',
    area: 'Coordination',
    practice: () => [game('dot-to-dot', 1)],
    tip: 'Do simple dot-to-dots with a chunky crayon, or draw roads on paper for toy cars to follow.',
  },
  'feel:faces': {
    label: 'Naming feelings',
    area: 'Feelings',
    practice: () => [game('feelings-faces', 5)],
    tip: 'Name feelings in stories and everyday moments: "He looks cross. Why do you think?"',
  },
}

export function skillInfo(id: string): SkillInfo | undefined {
  const fixed = FIXED[id]
  if (fixed) return { id, ...fixed }

  if (id.startsWith('sound:')) {
    const s = SOUND_BY_ID[id.slice(6)]
    if (!s) return undefined
    return {
      id,
      label: `The sound “${s.grapheme}” (as in ${s.keyword})`,
      area: 'Phonics',
      practice: (p) =>
        p.phonicsStage === 0
          ? [game('sound-to-picture', 4, s.id)]
          : [game('sound-to-picture', 3, s.id), game('sound-to-letter', 3, s.id)],
      tip: `Play I Spy with this sound: "I spy something with ${s.grapheme} in it, like ${s.keyword}." Do the action together: ${s.action}`,
    }
  }

  if (id.startsWith('trace:')) {
    const shape = SHAPE_BY_ID[id.slice(6)]
    if (!shape) return undefined
    const label =
      shape.kind === 'letter' ? `Writing the letter ${shape.label}` :
      shape.kind === 'digit' ? `Writing the number ${shape.label}` :
      shape.kind === 'picture' ? `Drawing a ${shape.label}` :
      `Pre-writing pattern: ${shape.label.toLowerCase()}`
    return {
      id,
      label,
      area: 'Writing and drawing',
      practice: () => [{ kind: 'trace', traceKind: shape.kind, rounds: 2, focus: shape.id }],
      tip:
        shape.kind === 'picture' || shape.kind === 'pattern'
          ? 'Draw it big first: with chalk outside, a finger in sand or a paintbrush and water on a fence.'
          : 'Practise it big before small: in the air, in sand, or with a wet finger on a window. Say where it starts and which way it goes.',
    }
  }
  return undefined
}

/** Practice for a pair of mixed-up sounds, e.g. "b|d". */
export function mixUpPractice(key: string): PracticeStep[] {
  return [game('sound-to-letter', 6, key)]
}

export const MIX_UP_TIP =
  'Mixing up look-alike or sound-alike pairs is normal at this age. Practise one at a time with its picture (b for ball, d for dog) before putting them side by side.'
