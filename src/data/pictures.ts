// Picture bank used by the matching games. Emoji are placeholder art until
// illustrated assets are produced; every entry is tagged with the sound ids it
// contains and where they sit in the word.

import type { SoundPosition } from './sounds'

export interface Picture {
  word: string
  emoji: string
  /** sound id -> where it sits in the spoken word */
  sounds: Record<string, SoundPosition>
}

const p = (word: string, emoji: string, first: string, more: Record<string, SoundPosition> = {}): Picture => ({
  word,
  emoji,
  sounds: { [first]: 'start', ...more },
})

export const PICTURES: Picture[] = [
  // set 1
  p('sun', '☀️', 's'), p('sock', '🧦', 's', { ck: 'end' }), p('snake', '🐍', 's'), p('star', '⭐', 's', { ar: 'end' }), p('spoon', '🥄', 's', { oo: 'middle' }),
  p('apple', '🍎', 'a'), p('ant', '🐜', 'a'), p('alligator', '🐊', 'a'), p('ambulance', '🚑', 'a'),
  p('tiger', '🐅', 't', { er: 'end' }), p('tent', '⛺', 't'), p('tomato', '🍅', 't'), p('tooth', '🦷', 't', { th: 'end' }), p('turtle', '🐢', 't'),
  p('pig', '🐖', 'p'), p('pizza', '🍕', 'p'), p('penguin', '🐧', 'p'), p('pear', '🍐', 'p'), p('panda', '🐼', 'p'),
  // set 2
  p('insect', '🐛', 'i'), p('ink', '🖋️', 'i'),
  p('nose', '👃', 'n'), p('nut', '🥜', 'n'), p('nest', '🪺', 'n'), p('net', '🥅', 'n'),
  p('moon', '🌙', 'm', { oo: 'middle' }), p('mouse', '🐭', 'm'), p('monkey', '🐒', 'm'), p('milk', '🥛', 'm'), p('mushroom', '🍄', 'm'),
  p('dog', '🐕', 'd'), p('duck', '🦆', 'd', { ck: 'end' }), p('drum', '🥁', 'd'), p('door', '🚪', 'd'), p('dinosaur', '🦕', 'd'),
  // set 3
  p('goat', '🐐', 'g', { oa: 'middle' }), p('gift', '🎁', 'g'), p('guitar', '🎸', 'g'), p('gorilla', '🦍', 'g'), p('grapes', '🍇', 'g'),
  p('octopus', '🐙', 'o'), p('orange', '🍊', 'o'), p('otter', '🦦', 'o', { er: 'end' }), p('ox', '🐂', 'o'),
  p('cat', '🐈', 'c'), p('car', '🚗', 'c', { ar: 'end' }), p('cake', '🎂', 'c'), p('carrot', '🥕', 'c'), p('cow', '🐄', 'c', { ow: 'end' }), p('cup', '☕', 'c'),
  p('kite', '🪁', 'k'), p('kangaroo', '🦘', 'k'), p('key', '🔑', 'k'), p('king', '🤴', 'k', { ng: 'end' }), p('koala', '🐨', 'k'),
  // set 4
  p('egg', '🥚', 'e'), p('elephant', '🐘', 'e'), p('elf', '🧝', 'e'), p('envelope', '✉️', 'e'),
  p('umbrella', '☂️', 'u'), p('up', '⬆️', 'u'),
  p('rabbit', '🐇', 'r'), p('rainbow', '🌈', 'r', { ai: 'middle' }), p('robot', '🤖', 'r'), p('rocket', '🚀', 'r', { ck: 'middle' }), p('ring', '💍', 'r', { ng: 'end' }), p('rose', '🌹', 'r'),
  // set 5
  p('hat', '🎩', 'h'), p('horse', '🐎', 'h', { or: 'middle' }), p('house', '🏠', 'h'), p('hen', '🐔', 'h'), p('hedgehog', '🦔', 'h'), p('heart', '❤️', 'h', { ar: 'middle' }),
  p('ball', '⚽', 'b', { ll: 'end' }), p('bee', '🐝', 'b', { ee: 'end' }), p('banana', '🍌', 'b'), p('bus', '🚌', 'b'), p('bear', '🐻', 'b'), p('bed', '🛏️', 'b'),
  p('fish', '🐟', 'f', { sh: 'end' }), p('fox', '🦊', 'f', { x: 'end' }), p('frog', '🐸', 'f'), p('fire', '🔥', 'f'), p('flower', '🌸', 'f', { ow: 'middle', er: 'end' }), p('feather', '🪶', 'f', { th: 'middle', er: 'end' }),
  p('lion', '🦁', 'l'), p('leaf', '🍃', 'l'), p('lemon', '🍋', 'l'), p('ladybird', '🐞', 'l'), p('lollipop', '🍭', 'l'), p('log', '🪵', 'l'),
  p('shell', '🐚', 'sh', { ll: 'end' }), p('dress', '👗', 'd', { ss: 'end' }), p('cliff', '🏔️', 'c', { ff: 'end' }),
  // set 6-7
  p('jellyfish', '🪼', 'j', { sh: 'end' }), p('juice', '🧃', 'j'), p('jeans', '👖', 'j'),
  p('van', '🚐', 'v'), p('violin', '🎻', 'v'), p('volcano', '🌋', 'v'),
  p('web', '🕸️', 'w'), p('watch', '⌚', 'w'), p('worm', '🪱', 'w'), p('window', '🪟', 'w'), p('wolf', '🐺', 'w'),
  p('box', '📦', 'b', { x: 'end' }),
  p('yo-yo', '🪀', 'y'), p('yarn', '🧶', 'y', { ar: 'middle' }),
  p('zebra', '🦓', 'z'), p('zero', '0️⃣', 'z'),
  p('queen', '👸', 'qu', { ee: 'middle' }), p('question', '❓', 'qu'),
  // set 8
  p('cheese', '🧀', 'ch', { ee: 'middle' }), p('chick', '🐤', 'ch', { ck: 'end' }), p('chair', '🪑', 'ch', { air: 'end' }), p('cherries', '🍒', 'ch'),
  p('sheep', '🐑', 'sh', { ee: 'middle' }), p('ship', '🚢', 'sh'), p('shoe', '👟', 'sh'), p('shark', '🦈', 'sh', { ar: 'middle' }),
  p('thumb', '👍', 'th'), p('thread', '🧵', 'th'),
  // set 9-12 (vowel sounds mostly in the middle or end)
  p('rain', '🌧️', 'r', { ai: 'middle' }), p('snail', '🐌', 's', { ai: 'middle' }), p('sail', '⛵', 's', { ai: 'middle' }), p('nail', '💅', 'n', { ai: 'middle' }),
  p('tree', '🌳', 't', { ee: 'end' }), p('feet', '🦶', 'f', { ee: 'middle' }),
  p('light', '💡', 'l', { igh: 'middle' }), p('night', '🌃', 'n', { igh: 'middle' }),
  p('boat', '🚤', 'b', { oa: 'middle' }), p('coat', '🧥', 'c', { oa: 'middle' }), p('soap', '🧼', 's', { oa: 'middle' }), p('toast', '🍞', 't', { oa: 'middle' }),
  p('boot', '👢', 'b', { oo: 'middle' }),
  p('book', '📖', 'b', { oo2: 'middle' }), p('hook', '🪝', 'h', { oo2: 'middle' }), p('wood', '🌲', 'w', { oo2: 'middle' }),
  p('farm', '🚜', 'f', { ar: 'middle' }), p('arm', '💪', 'ar'),
  p('fork', '🍴', 'f', { or: 'middle' }), p('corn', '🌽', 'c', { or: 'middle' }), p('storm', '⛈️', 's', { or: 'middle' }),
  p('purse', '👛', 'p', { ur: 'middle' }), p('turkey', '🦃', 't', { ur: 'middle' }), p('church', '⛪', 'ch', { ur: 'middle' }), p('surf', '🏄', 's', { ur: 'middle' }),
  p('owl', '🦉', 'ow'), p('crown', '👑', 'c', { ow: 'middle' }),
  p('coin', '🪙', 'c', { oi: 'middle' }), p('oil', '🛢️', 'oi'),
  p('ear', '👂', 'ear'), p('beard', '🧔', 'b', { ear: 'middle' }), p('deer', '🦌', 'd', { ear: 'end' }),
  p('hair', '💇', 'h', { air: 'end' }), p('fair', '🎡', 'f', { air: 'end' }),
  p('cure', '🩹', 'c', { ure: 'end' }),
  p('ladder', '🪜', 'l', { er: 'end' }), p('letter', '💌', 'l', { er: 'end' }), p('spider', '🕷️', 's', { er: 'end' }),
]

/**
 * Pictures whose emoji is too ambiguous to name reliably out of context. They
 * stay available for later vowel-sound games but are never used for
 * first-sound matching or as distractors.
 */
export const AMBIGUOUS = new Set(['surf', 'night', 'wood', 'storm', 'up', 'ink', 'cure', 'fair', 'hair', 'letter', 'zero', 'question', 'oil', 'arm', 'beard', 'thread', 'cliff', 'dress', 'ox', 'elf', 'envelope', 'church', 'hook', 'purse', 'nail', 'farm', 'coat', 'soap', 'toast', 'feet', 'light', 'sail'])

export const CLEAR_PICTURES = PICTURES.filter((x) => !AMBIGUOUS.has(x.word))

export const PICTURE_BY_WORD: Record<string, Picture> = Object.fromEntries(PICTURES.map((x) => [x.word, x]))

export function picturesWithSound(soundId: string, position?: SoundPosition): Picture[] {
  const pool = position === 'start' ? CLEAR_PICTURES : PICTURES
  return pool.filter((x) => x.sounds[soundId] && (!position || x.sounds[soundId] === position))
}

export function firstSoundOf(pic: Picture): string {
  return Object.entries(pic.sounds).find(([, pos]) => pos === 'start')?.[0] ?? ''
}

// Stage 0: "Sound Safari" — who makes this sound?
export interface SafariItem {
  thing: string
  emoji: string
  noise: string
  /** sound effect key in the sfx pack */
  sfx: string
}

export const SAFARI: SafariItem[] = [
  { thing: 'cow', emoji: '🐄', noise: 'moo, moo', sfx: 'cow' },
  { thing: 'dog', emoji: '🐕', noise: 'woof, woof', sfx: 'dog' },
  { thing: 'duck', emoji: '🦆', noise: 'quack, quack', sfx: 'duck' },
  { thing: 'sheep', emoji: '🐑', noise: 'baa, baa', sfx: 'sheep' },
  { thing: 'pig', emoji: '🐖', noise: 'oink, oink', sfx: 'pig' },
  { thing: 'cat', emoji: '🐈', noise: 'meow', sfx: 'cat' },
  { thing: 'snake', emoji: '🐍', noise: 'hisss', sfx: 'snake' },
  { thing: 'bee', emoji: '🐝', noise: 'buzzz', sfx: 'bee' },
  { thing: 'owl', emoji: '🦉', noise: 'twit twoo', sfx: 'owl' },
  { thing: 'lion', emoji: '🦁', noise: 'roar!', sfx: 'lion' },
  { thing: 'clock', emoji: '⏰', noise: 'tick tock, tick tock', sfx: 'clock' },
  { thing: 'train', emoji: '🚂', noise: 'choo choo!', sfx: 'train' },
  { thing: 'car', emoji: '🚗', noise: 'beep beep!', sfx: 'car' },
  { thing: 'drum', emoji: '🥁', noise: 'boom, boom, boom', sfx: 'drum-beat' },
  { thing: 'bell', emoji: '🔔', noise: 'ding dong', sfx: 'bell' },
  { thing: 'horse', emoji: '🐎', noise: 'neigh!', sfx: 'horse' },
]

// Rhyme families for Rhyme Pairs (memory game).
export const RHYME_FAMILIES: { word: string; emoji: string }[][] = [
  [{ word: 'cat', emoji: '🐈' }, { word: 'hat', emoji: '🎩' }, { word: 'bat', emoji: '🦇' }, { word: 'rat', emoji: '🐀' }],
  [{ word: 'dog', emoji: '🐕' }, { word: 'log', emoji: '🪵' }, { word: 'frog', emoji: '🐸' }],
  [{ word: 'bee', emoji: '🐝' }, { word: 'tree', emoji: '🌳' }, { word: 'key', emoji: '🔑' }],
  [{ word: 'moon', emoji: '🌙' }, { word: 'spoon', emoji: '🥄' }],
  [{ word: 'cake', emoji: '🎂' }, { word: 'snake', emoji: '🐍' }],
  [{ word: 'bear', emoji: '🐻' }, { word: 'chair', emoji: '🪑' }, { word: 'pear', emoji: '🍐' }],
  [{ word: 'star', emoji: '⭐' }, { word: 'car', emoji: '🚗' }, { word: 'jar', emoji: '🫙' }],
  [{ word: 'goat', emoji: '🐐' }, { word: 'boat', emoji: '🚤' }, { word: 'coat', emoji: '🧥' }],
  [{ word: 'house', emoji: '🏠' }, { word: 'mouse', emoji: '🐭' }],
  [{ word: 'king', emoji: '🤴' }, { word: 'ring', emoji: '💍' }],
  [{ word: 'sock', emoji: '🧦' }, { word: 'clock', emoji: '⏰' }, { word: 'lock', emoji: '🔒' }],
  [{ word: 'fox', emoji: '🦊' }, { word: 'box', emoji: '📦' }],
  [{ word: 'bug', emoji: '🐛' }, { word: 'mug', emoji: '☕' }],
  [{ word: 'fan', emoji: '🪭' }, { word: 'van', emoji: '🚐' }, { word: 'pan', emoji: '🍳' }],
  [{ word: 'bed', emoji: '🛏️' }, { word: 'red', emoji: '🟥' }],
  [{ word: 'snail', emoji: '🐌' }, { word: 'whale', emoji: '🐋' }],
]
