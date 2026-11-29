// Decodable words for blending (Sound Train, Robot Talk). Each word lists the
// sound ids it is built from, so a word only appears once every sound in it is
// unlocked for the child.

import { SOUNDS } from './sounds'

const SOUND_GRAPHEME: Record<string, string> = Object.fromEntries(SOUNDS.map((s) => [s.id, s.grapheme]))

export interface BlendWord {
  word: string
  emoji: string
  sounds: string[]
}

const w = (word: string, emoji: string, sounds: string): BlendWord => ({ word, emoji, sounds: sounds.split(' ') })

export const BLEND_WORDS: BlendWord[] = [
  w('sat', '🪑', 's a t'), 
  w('pin', '📌', 'p i n'), w('tin', '🥫', 't i n'), w('map', '🗺️', 'm a p'), 
  w('dig', '⛏️', 'd i g'), w('pig', '🐖', 'p i g'), w('dog', '🐕', 'd o g'),
  w('pot', '🪴', 'p o t'), w('top', '🔝', 't o p'), w('cat', '🐈', 'c a t'), w('cap', '🧢', 'c a p'), 
  w('duck', '🦆', 'd u ck'), w('net', '🥅', 'n e t'), w('pen', '🖊️', 'p e n'),
  w('sun', '☀️', 's u n'), w('nut', '🥜', 'n u t'), w('cup', '☕', 'c u p'), w('mug', '☕', 'm u g'), w('rat', '🐀', 'r a t'),
  w('rock', '🪨', 'r o ck'), w('hat', '🎩', 'h a t'), w('bus', '🚌', 'b u s'), w('bed', '🛏️', 'b e d'),
  w('bat', '🦇', 'b a t'), w('bug', '🐛', 'b u g'), w('fig', '🫐', 'f i g'), w('log', '🪵', 'l o g'),
  w('lip', '👄', 'l i p'), w('bell', '🔔', 'b e ll'), w('doll', '🪆', 'd o ll'), 
  w('jam', '🍓', 'j a m'), w('web', '🕸️', 'w e b'), w('box', '📦', 'b o x'), w('fox', '🦊', 'f o x'),
  w('buzz', '🐝', 'b u zz'), w('quack', '🦆', 'qu a ck'),
  w('chip', '🍟', 'ch i p'), w('chick', '🐤', 'ch i ck'), w('ship', '🚢', 'sh i p'), w('fish', '🐟', 'f i sh'), w('shell', '🐚', 'sh e ll'),
  w('moth', '🦋', 'm o th'), w('ring', '💍', 'r i ng'), w('king', '🤴', 'k i ng'),
  w('rain', '🌧️', 'r ai n'), w('tail', '🐒', 't ai l'), w('bee', '🐝', 'b ee'), w('night', '🌃', 'n igh t'),
  w('light', '💡', 'l igh t'), w('boat', '🚤', 'b oa t'), w('goat', '🐐', 'g oa t'), w('moon', '🌙', 'm oo n'), w('food', '🍲', 'f oo d'),
  w('book', '📖', 'b oo2 k'), w('car', '🚗', 'c ar'), w('farm', '🚜', 'f ar m'), 
  w('corn', '🌽', 'c or n'), w('surf', '🏄', 's ur f'), w('cow', '🐄', 'c ow'), 
  w('hair', '💇', 'h air'), w('chair', '🪑', 'ch air'),
]

/** The written pieces of a word, one per sound: ship -> sh, i, p. */
export function graphemesOf(w: { sounds: string[] }): string[] {
  return w.sounds.map((id) => SOUND_GRAPHEME[id] ?? id)
}

// Alien (made-up) words for "Silly or Real?", like the Year 1 phonics check.
// Checked by hand so none is a real or rude English word.
export const ALIEN_WORDS: BlendWord[] = [
  w('mip', '👽', 'm i p'), w('nid', '👽', 'n i d'), w('tid', '👽', 't i d'), w('pim', '👽', 'p i m'),
  w('pid', '👽', 'p i d'), w('dop', '👽', 'd o p'), w('kib', '👽', 'k i b'), w('cug', '👽', 'c u g'),
  w('teck', '👽', 't e ck'), w('nug', '👽', 'n u g'), w('rup', '👽', 'r u p'), w('heg', '👽', 'h e g'),
  w('bim', '👽', 'b i m'), w('fot', '👽', 'f o t'), w('lom', '👽', 'l o m'), w('jav', '👽', 'j a v'),
  w('wib', '👽', 'w i b'), w('yat', '👽', 'y a t'), w('zon', '👽', 'z o n'), w('vop', '👽', 'v o p'),
  w('quib', '👽', 'qu i b'), w('chom', '👽', 'ch o m'), w('shib', '👽', 'sh i b'), w('thod', '👽', 'th o d'),
  w('nait', '👽', 'n ai t'), w('meep', '👽', 'm ee p'), w('pight', '👽', 'p igh t'), w('loap', '👽', 'l oa p'),
  w('joom', '👽', 'j oo m'), w('tarb', '👽', 't ar b'), w('dorp', '👽', 'd or p'), w('turp', '👽', 't ur p'),
  w('pown', '👽', 'p ow n'), w('moip', '👽', 'm oi p'), w('vair', '👽', 'v air'), w('sut', '👽', 's u t'),
  w('pag', '👽', 'p a g'), w('tob', '👽', 't o b'), w('mub', '👽', 'm u b'), w('nep', '👽', 'n e p'),
]

/** Tricky words with the part that can't be sounded out yet. */
export const TRICKY_PARTS: Record<string, string> = {
  the: 'e', to: 'o', I: 'I', no: 'o', go: 'o', into: 'o',
  he: 'e', she: 'e', we: 'e', me: 'e', be: 'e', was: 'as', you: 'ou', they: 'ey', all: 'a', are: 're', my: 'y', her: 'er',
}
