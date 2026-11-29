// Phonics sequence for Sound Garden, following the common Letters and Sounds
// phase order (Phase 2 = sets 1-5, Phase 3 = sets 6-12).
//
// `tts` is a best-effort spelling for the device's speech synthesiser. Speech
// synthesis cannot make truly pure phonemes, so production builds should drop
// recorded audio into public/audio/sounds/<id>.mp3 and list the id in
// RECORDED_SOUNDS (see lib/speech.ts). Recordings always win over `tts`.

export type SoundPosition = 'start' | 'middle' | 'end'

export interface SoundCard {
  id: string
  grapheme: string
  stage: 1 | 2
  set: number
  tts: string
  keyword: string
  emoji: string
  /** Where the sound sits in its keyword and most practice words. */
  position: SoundPosition
  /** Our own action and rhyme for the card (not borrowed from a commercial scheme). */
  action: string
  stretchy: boolean
}

const c = (
  id: string,
  set: number,
  tts: string,
  keyword: string,
  emoji: string,
  action: string,
  opts: { position?: SoundPosition; stretchy?: boolean; grapheme?: string } = {},
): SoundCard => ({
  id,
  grapheme: opts.grapheme ?? id,
  stage: set <= 5 ? 1 : 2,
  set,
  tts,
  keyword,
  emoji,
  position: opts.position ?? 'start',
  action,
  stretchy: opts.stretchy ?? false,
})

export const SOUNDS: SoundCard[] = [
  // Set 1
  c('s', 1, 'sss', 'snake', '🐍', 'Wiggle your hand like a snake: sss!', { stretchy: true }),
  c('a', 1, 'a', 'apple', '🍎', 'Pretend to bite an apple: a, a, a!'),
  c('t', 1, 'tuh', 'tiger', '🐅', 'Tap your toes: t, t, t!'),
  c('p', 1, 'puh', 'pig', '🐖', 'Puff out a candle: p, p, p!'),
  // Set 2
  c('i', 2, 'ih', 'insect', '🐞', 'Wiggle your fingers like an insect: i, i, i!'),
  c('n', 2, 'nnn', 'net', '🥅', 'Throw a net: nnn!', { stretchy: true }),
  c('m', 2, 'mmm', 'moon', '🌙', 'Rub your tummy: mmm!', { stretchy: true }),
  c('d', 2, 'duh', 'dog', '🐕', 'Bang a drum: d, d, d!'),
  // Set 3
  c('g', 3, 'guh', 'goat', '🐐', 'Gulp some water: g, g, g!'),
  c('o', 3, 'o', 'octopus', '🐙', 'Wave eight arms: o, o, o!'),
  c('c', 3, 'kuh', 'cat', '🐈', 'Click your fingers: c, c, c!'),
  c('k', 3, 'kuh', 'kite', '🪁', 'Fly a kite: k, k, k!'),
  // Set 4
  c('ck', 4, 'kuh', 'duck', '🦆', 'Quack with your hands: ck, ck!', { position: 'end' }),
  c('e', 4, 'eh', 'egg', '🥚', 'Crack an egg: e, e, e!'),
  c('u', 4, 'uh', 'umbrella', '☂️', 'Put up your umbrella: u, u, u!'),
  c('r', 4, 'rrr', 'rabbit', '🐇', 'Hop like a rabbit: rrr!', { stretchy: true }),
  // Set 5
  c('h', 5, 'hh', 'hat', '🎩', 'Pant like a puppy: h, h, h!'),
  c('b', 5, 'buh', 'ball', '⚽', 'Bounce a ball: b, b, b!'),
  c('f', 5, 'fff', 'fish', '🐟', 'Swim like a fish: fff!', { stretchy: true }),
  c('ff', 5, 'fff', 'cliff', '🏔️', 'Two fish swim together: fff!', { position: 'end', stretchy: true }),
  c('l', 5, 'lll', 'lemon', '🍋', 'Lick a lolly: lll!', { stretchy: true }),
  c('ll', 5, 'lll', 'ball', '⚽', 'Two lollies: lll!', { position: 'end', stretchy: true }),
  c('ss', 5, 'sss', 'dress', '👗', 'Two snakes hiss: sss!', { position: 'end', stretchy: true }),
  // Set 6
  c('j', 6, 'juh', 'juice', '🧃', 'Sip some juice: j, j, j!'),
  c('v', 6, 'vvv', 'violin', '🎻', 'Play a violin: vvv!', { stretchy: true }),
  c('w', 6, 'wuh', 'web', '🕸️', 'Blow the wind: w, w, w!'),
  c('x', 6, 'ks', 'box', '📦', 'Make a cross with your arms: ks!', { position: 'end' }),
  // Set 7
  c('y', 7, 'yuh', 'yacht', '🛥️', 'Wave from a yacht: y, y, y!'),
  c('z', 7, 'zzz', 'zebra', '🦓', 'Buzz like a bee: zzz!', { stretchy: true }),
  c('zz', 7, 'zzz', 'buzz', '🐝', 'Two bees buzz: zzz!', { position: 'end', stretchy: true }),
  c('qu', 7, 'kwuh', 'queen', '👸', 'Put on a crown: qu, qu!'),
  // Set 8
  c('ch', 8, 'ch', 'cheese', '🧀', 'Be a train: ch, ch, ch!'),
  c('sh', 8, 'shh', 'sheep', '🐑', 'Finger on lips: shh!', { stretchy: true }),
  c('th', 8, 'th', 'thermometer', '🌡️', 'Show your tongue: th!', { stretchy: true }),
  c('ng', 8, 'ng', 'ring', '💍', 'Ring a bell: ng, ng!', { position: 'end', stretchy: true }),
  // Set 9
  c('ai', 9, 'ay', 'rain', '🌧️', 'Rain with your fingers: ai!', { position: 'middle', stretchy: true }),
  c('ee', 9, 'ee', 'tree', '🌳', 'Stretch tall like a tree: ee!', { position: 'end', stretchy: true }),
  c('igh', 9, 'eye', 'light', '💡', 'Switch on a light: igh!', { position: 'middle', stretchy: true }),
  c('oa', 9, 'oh', 'boat', '⛵', 'Row a boat: oa!', { position: 'middle', stretchy: true }),
  // Set 10
  c('oo', 10, 'oo', 'moon', '🌙', 'Point at the moon: oo!', { position: 'middle', stretchy: true }),
  c('oo2', 10, 'u', 'book', '📖', 'Open a book: oo!', { position: 'middle', grapheme: 'oo' }),
  c('ar', 10, 'ar', 'car', '🚗', 'Drive a car: ar!', { position: 'end', stretchy: true }),
  c('or', 10, 'or', 'corn', '🌽', 'Nibble some corn: or!', { position: 'middle', stretchy: true }),
  // Set 11
  c('ur', 11, 'er', 'purse', '👛', 'Open a purse: ur!', { position: 'middle', stretchy: true }),
  c('ow', 11, 'ow', 'cow', '🐄', 'Pretend you bumped your knee: ow!', { position: 'end', stretchy: true }),
  c('oi', 11, 'oy', 'oil', '🛢️', 'Oil a squeaky door: oi!', { position: 'middle', stretchy: true }),
  c('ear', 11, 'ear', 'deer', '🦌', 'Make antlers with your hands: ear!', { position: 'end', stretchy: true }),
  // Set 12
  c('air', 12, 'air', 'chair', '🪑', 'Sit on a chair: air!', { position: 'end', stretchy: true }),
  c('ure', 12, 'ure', 'cure', '🩹', 'Put on a plaster: ure!', { position: 'end', stretchy: true }),
  c('er', 12, 'uh', 'spider', '🕷️', 'Wiggle your fingers like a spider: er!', { position: 'end' }),
]

export const SOUND_BY_ID: Record<string, SoundCard> = Object.fromEntries(SOUNDS.map((s) => [s.id, s]))

export const MAX_SET = 12

export function soundsInSet(set: number): SoundCard[] {
  return SOUNDS.filter((s) => s.set === set)
}

/** Tricky words introduced alongside each stage. */
export const TRICKY_WORDS: Record<number, string[]> = {
  1: ['I', 'the', 'to', 'no', 'go', 'into'],
  2: ['he', 'she', 'we', 'me', 'be', 'was', 'you', 'they', 'all', 'are', 'my', 'her'],
}
