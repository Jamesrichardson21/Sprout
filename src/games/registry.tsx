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
  /** Whether it suits this child right now (used to pick games for Today's Path). */
  available: (p: Profile) => boolean
  /** Section heading on the world screen. */
  group?: string
  /** Rough age it suits (shown as "3+", "4+", "5+"); every game can be opened. */
  age: 3 | 4 | 5
}


const any = () => true
const lettersOn = (p: Profile) => p.phonicsStage >= 1
const canRead = (p: Profile) => lettersOn(p) && unlockedWords(p).length >= 3

const trace = (kind: 'pattern' | 'letter' | 'digit' | 'picture') => (props: GameProps) => <TraceGame kind={kind} {...props} />

export const GAMES: GameDef[] = [
  // Sound Garden
  { id: 'sound-deck', world: 'sound', group: 'Sound cards', age: 3, title: 'My Sound Deck', emoji: '🃏', component: SoundDeck, available: any },
  { id: 'picture-cards', world: 'sound', group: 'Sound cards', age: 3, title: 'Picture Cards', emoji: '🪑', component: PictureCards, available: any },
  { id: 'stretch-say', world: 'sound', group: 'Sound cards', age: 4, title: 'Stretch and Say', emoji: '🐢', component: StretchSay, available: any },
  { id: 'safari', world: 'sound', group: 'Listening', age: 3, title: 'Sound Safari', emoji: '🦁', component: SoundSafari, available: any },
  { id: 'rhyme-pairs', world: 'sound', group: 'Listening', age: 3, title: 'Rhyme Pairs', emoji: '🎵', component: RhymePairs, available: any },
  { id: 'robot-talk', world: 'sound', group: 'Listening', age: 3, title: 'Robot Talk', emoji: '🤖', component: RobotTalk, available: any },
  { id: 'sound-to-picture', world: 'sound', group: 'Listening', age: 3, title: 'Sound to Picture', emoji: '👂', component: SoundToPicture, available: any },
  { id: 'odd-one-out', world: 'sound', group: 'Listening', age: 3, title: 'Odd One Out', emoji: '🤔', component: OddOneOut, available: any },
  { id: 'where-sound', world: 'sound', group: 'Listening', age: 4, title: "Where's the Sound?", emoji: '🔎', component: WhereSound, available: (p) => p.age >= 4 },
  { id: 'sound-to-letter', world: 'sound', group: 'Letters and reading', age: 4, title: 'Sound to Letter', emoji: '🔤', component: SoundToLetter, available: lettersOn },
  { id: 'picture-to-sound', world: 'sound', group: 'Letters and reading', age: 4, title: 'Picture to Sound', emoji: '🖼️', component: PictureToSound, available: lettersOn },
  { id: 'sound-train', world: 'sound', group: 'Letters and reading', age: 4, title: 'Sound Train', emoji: '🚂', component: SoundTrain, available: canRead },
  { id: 'sound-buttons', world: 'sound', group: 'Letters and reading', age: 4, title: 'Sound Buttons', emoji: '🔘', component: SoundButtons, available: canRead },
  { id: 'word-builder', world: 'sound', group: 'Letters and reading', age: 5, title: 'Word Builder', emoji: '🧲', component: WordBuilder, available: (p) => canRead(p) && p.age >= 4 },
  { id: 'silly-or-real', world: 'sound', group: 'Letters and reading', age: 5, title: 'Silly or Real?', emoji: '👽', component: SillyOrReal, available: (p) => canRead(p) && p.age >= 4 },
  { id: 'tricky-tower', world: 'sound', group: 'Letters and reading', age: 5, title: 'Tricky Word Tower', emoji: '🏰', component: TrickyTower, available: (p) => p.phonicsStage >= 2 },
  { id: 'say-sound', world: 'sound', group: 'Say it', age: 4, title: 'Say the Sound', emoji: '🎤', component: SaySound, available: lettersOn },
  { id: 'read-aloud', world: 'sound', group: 'Say it', age: 5, title: 'Read it Aloud', emoji: '📖', component: ReadAloud, available: canRead },
  // Number Town
  { id: 'count-critters', world: 'number', group: 'Numbers', age: 3, title: 'Count the Critters', emoji: '🐞', component: CountCritters, available: any },
  { id: 'flash-peek', world: 'number', group: 'Numbers', age: 3, title: 'Flash Peek', emoji: '🎲', component: FlashPeek, available: any },
  { id: 'more-or-fewer', world: 'number', group: 'Numbers', age: 3, title: 'More or Fewer?', emoji: '🍎', component: MoreOrFewer, available: any },
  { id: 'numeral-match', world: 'number', group: 'Numbers', age: 3, title: 'Number Match', emoji: '🔢', component: NumeralMatch, available: any },
  { id: 'number-bonds', world: 'number', group: 'Numbers', age: 4, title: 'Block Builder', emoji: '🧱', component: NumberBonds, available: (p) => p.age >= 4 },
  { id: 'number-line', world: 'number', group: 'Numbers', age: 4, title: 'Number Line Hop', emoji: '🐸', component: NumberLineHop, available: (p) => p.age >= 4 },
  { id: 'pattern-train', world: 'number', group: 'Shapes, size and space', age: 3, title: 'Pattern Train', emoji: '🚃', component: PatternTrain, available: any },
  { id: 'shape-detective', world: 'number', group: 'Shapes, size and space', age: 3, title: 'Shape Detective', emoji: '🔷', component: ShapeDetective, available: any },
  { id: 'size-line-up', world: 'number', group: 'Shapes, size and space', age: 3, title: 'Size Line-Up', emoji: '📏', component: SizeLineUp, available: any },
  { id: 'bus-directions', world: 'number', group: 'Shapes, size and space', age: 4, title: 'Bus Driver', emoji: '🚌', component: BusDirections, available: (p) => p.age >= 4 },
  // Mark Makers
  { id: 'fireflies', world: 'mark', age: 3, title: 'Catch the Fireflies', emoji: '✨', component: Fireflies, available: any },
  { id: 'trace-pattern', world: 'mark', age: 3, title: 'Pattern Paths', emoji: '〰️', component: trace('pattern'), available: any },
  { id: 'trace-picture', world: 'mark', age: 3, title: 'Picture Tracing', emoji: '🏠', component: trace('picture'), available: any },
  { id: 'trace-digit', world: 'mark', age: 3, title: 'Number Tracing', emoji: '🔢', component: trace('digit'), available: any },
  { id: 'trace-letter', world: 'mark', age: 4, title: 'Letter Tracing', emoji: '✏️', component: trace('letter'), available: (p) => p.age >= 4 },
  { id: 'dot-to-dot', world: 'mark', age: 3, title: 'Dot-to-Dot', emoji: '🔵', component: DotToDot, available: any },
  { id: 'free-draw', world: 'mark', age: 3, title: 'Free Draw', emoji: '🎨', component: FreeDraw, available: any },
  // Wiggle Room and Feelings Forest
  { id: 'wiggle', world: 'wiggle', age: 3, title: 'Wiggle Time', emoji: '💃', component: WiggleBreak, available: any },
  { id: 'feelings-faces', world: 'feelings', age: 3, title: 'Feelings Faces', emoji: '😊', component: FeelingsFaces, available: any },
  { id: 'bubble-breathing', world: 'feelings', age: 3, title: 'Bubble Breathing', emoji: '🫧', component: BubbleBreathing, available: any },
]

export const GAME_BY_ID: Record<string, GameDef> = Object.fromEntries(GAMES.map((g) => [g.id, g]))
