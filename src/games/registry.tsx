import type { ComponentType } from 'react'
import type { Profile } from '../lib/profile'
import type { GameProps } from './types'
import { OddOneOut, PictureToSound, RhymePairs, RobotTalk, SoundDeck, SoundSafari, SoundToLetter, SoundToPicture, SoundTrain } from './sound'
import { CountCritters, FlashPeek, MoreOrFewer, NumberBonds, NumeralMatch, PatternTrain } from './number'
import { DotToDot, Fireflies, FreeDraw, TraceGame } from './mark'
import { BubbleBreathing, FeelingsFaces, WiggleBreak } from './wellbeing'
import { PictureCards, SillyOrReal, SoundButtons, StretchSay, TrickyTower, WhereSound, WordBuilder } from './phonics'
import { ReadAloud, SaySound } from './sayit'
import { BusDirections, NumberLineHop, ShapeDetective, SizeLineUp } from './space'
import { unlockedWords } from '../lib/curriculum'

export type WorldId = 'sound' | 'number' | 'mark' | 'wiggle' | 'feelings' | 'story' | 'wonder' | 'make'

export interface World {
  id: WorldId
  title: string
  emoji: string
  colour: string
  live: boolean
}

export const WORLDS: World[] = [
  { id: 'sound', title: 'Sound Garden', emoji: '🌻', colour: '#7cc576', live: true },
  { id: 'number', title: 'Number Town', emoji: '🏘️', colour: '#5fb3e8', live: true },
  { id: 'mark', title: 'Mark Makers', emoji: '✏️', colour: '#f6a24b', live: true },
  { id: 'wiggle', title: 'Wiggle Room', emoji: '💃', colour: '#ef7b9a', live: true },
  { id: 'feelings', title: 'Feelings Forest', emoji: '🌳', colour: '#9b84e0', live: true },
  { id: 'story', title: 'Story Tree', emoji: '📚', colour: '#c9b18c', live: false },
  { id: 'wonder', title: 'Wonder Lab', emoji: '🔬', colour: '#7fd1c7', live: false },
  { id: 'make', title: 'Make Studio', emoji: '🎨', colour: '#f2c94c', live: false },
]

export interface GameDef {
  id: string
  world: WorldId
  title: string
  emoji: string
  component: ComponentType<GameProps>
  /** Whether this child can play it right now. */
  available: (p: Profile) => boolean
}

const any = () => true
const lettersOn = (p: Profile) => p.phonicsStage >= 1
const canRead = (p: Profile) => lettersOn(p) && unlockedWords(p).length >= 3

const trace = (kind: 'pattern' | 'letter' | 'digit' | 'picture') => (props: GameProps) => <TraceGame kind={kind} {...props} />

export const GAMES: GameDef[] = [
  { id: 'safari', world: 'sound', title: 'Sound Safari', emoji: '🦁', component: SoundSafari, available: any },
  { id: 'rhyme-pairs', world: 'sound', title: 'Rhyme Pairs', emoji: '🎵', component: RhymePairs, available: any },
  { id: 'robot-talk', world: 'sound', title: 'Robot Talk', emoji: '🤖', component: RobotTalk, available: any },
  { id: 'sound-to-picture', world: 'sound', title: 'Sound to Picture', emoji: '👂', component: SoundToPicture, available: any },
  { id: 'odd-one-out', world: 'sound', title: 'Odd One Out', emoji: '🤔', component: OddOneOut, available: any },
  { id: 'sound-deck', world: 'sound', title: 'My Sound Deck', emoji: '🃏', component: SoundDeck, available: lettersOn },
  { id: 'sound-to-letter', world: 'sound', title: 'Sound to Letter', emoji: '🔤', component: SoundToLetter, available: lettersOn },
  { id: 'picture-to-sound', world: 'sound', title: 'Picture to Sound', emoji: '🖼️', component: PictureToSound, available: lettersOn },
  { id: 'sound-train', world: 'sound', title: 'Sound Train', emoji: '🚂', component: SoundTrain, available: canRead },
  { id: 'picture-cards', world: 'sound', title: 'Picture Cards', emoji: '🪑', component: PictureCards, available: lettersOn },
  { id: 'where-sound', world: 'sound', title: "Where's the Sound?", emoji: '🔎', component: WhereSound, available: (p) => p.age >= 4 },
  { id: 'say-sound', world: 'sound', title: 'Say the Sound', emoji: '🎤', component: SaySound, available: lettersOn },
  { id: 'stretch-say', world: 'sound', title: 'Stretch and Say', emoji: '🐢', component: StretchSay, available: canRead },
  { id: 'sound-buttons', world: 'sound', title: 'Sound Buttons', emoji: '🔘', component: SoundButtons, available: canRead },
  { id: 'word-builder', world: 'sound', title: 'Word Builder', emoji: '🧲', component: WordBuilder, available: (p) => canRead(p) && p.age >= 4 },
  { id: 'read-aloud', world: 'sound', title: 'Read it Aloud', emoji: '📖', component: ReadAloud, available: canRead },
  { id: 'silly-or-real', world: 'sound', title: 'Silly or Real?', emoji: '👽', component: SillyOrReal, available: (p) => canRead(p) && p.age >= 4 },
  { id: 'tricky-tower', world: 'sound', title: 'Tricky Word Tower', emoji: '🏰', component: TrickyTower, available: (p) => p.phonicsStage >= 2 },

  { id: 'count-critters', world: 'number', title: 'Count the Critters', emoji: '🐞', component: CountCritters, available: any },
  { id: 'flash-peek', world: 'number', title: 'Flash Peek', emoji: '🎲', component: FlashPeek, available: any },
  { id: 'more-or-fewer', world: 'number', title: 'More or Fewer?', emoji: '🍎', component: MoreOrFewer, available: any },
  { id: 'numeral-match', world: 'number', title: 'Number Match', emoji: '🔢', component: NumeralMatch, available: any },
  { id: 'pattern-train', world: 'number', title: 'Pattern Train', emoji: '🚃', component: PatternTrain, available: any },
  { id: 'number-bonds', world: 'number', title: 'Block Builder', emoji: '🧱', component: NumberBonds, available: (p) => p.age >= 4 },
  { id: 'shape-detective', world: 'number', title: 'Shape Detective', emoji: '🔷', component: ShapeDetective, available: any },
  { id: 'size-line-up', world: 'number', title: 'Size Line-Up', emoji: '📏', component: SizeLineUp, available: any },
  { id: 'number-line', world: 'number', title: 'Number Line Hop', emoji: '🐸', component: NumberLineHop, available: (p) => p.age >= 4 },
  { id: 'bus-directions', world: 'number', title: 'Bus Driver', emoji: '🚌', component: BusDirections, available: (p) => p.age >= 4 },

  { id: 'fireflies', world: 'mark', title: 'Catch the Fireflies', emoji: '✨', component: Fireflies, available: any },
  { id: 'trace-pattern', world: 'mark', title: 'Pattern Paths', emoji: '〰️', component: trace('pattern'), available: any },
  { id: 'trace-picture', world: 'mark', title: 'Picture Tracing', emoji: '🏠', component: trace('picture'), available: any },
  { id: 'trace-digit', world: 'mark', title: 'Number Tracing', emoji: '🔢', component: trace('digit'), available: any },
  { id: 'trace-letter', world: 'mark', title: 'Letter Tracing', emoji: '✏️', component: trace('letter'), available: (p) => p.age >= 4 },
  { id: 'dot-to-dot', world: 'mark', title: 'Dot-to-Dot', emoji: '🔵', component: DotToDot, available: any },
  { id: 'free-draw', world: 'mark', title: 'Free Draw', emoji: '🎨', component: FreeDraw, available: any },

  { id: 'wiggle', world: 'wiggle', title: 'Wiggle Time', emoji: '💃', component: WiggleBreak, available: any },
  { id: 'feelings-faces', world: 'feelings', title: 'Feelings Faces', emoji: '😊', component: FeelingsFaces, available: any },
  { id: 'bubble-breathing', world: 'feelings', title: 'Bubble Breathing', emoji: '🫧', component: BubbleBreathing, available: any },
]

export const GAME_BY_ID: Record<string, GameDef> = Object.fromEntries(GAMES.map((g) => [g.id, g]))
