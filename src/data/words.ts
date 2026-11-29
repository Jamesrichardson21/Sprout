// Decodable words for blending (Sound Train, Robot Talk). Each word lists the
// sound ids it is built from, so a word only appears once every sound in it is
// unlocked for the child.

export interface BlendWord {
  word: string
  emoji: string
  sounds: string[]
}

const w = (word: string, emoji: string, sounds: string): BlendWord => ({ word, emoji, sounds: sounds.split(' ') })

export const BLEND_WORDS: BlendWord[] = [
  w('sat', '🪑', 's a t'), w('tap', '🚰', 't a p'), w('pat', '🤚', 'p a t'),
  w('pin', '📌', 'p i n'), w('tin', '🥫', 't i n'), w('map', '🗺️', 'm a p'), w('pan', '🍳', 'p a n'), w('nap', '😴', 'n a p'),
  w('dad', '👨', 'd a d'), w('sit', '🧘', 's i t'), w('dig', '⛏️', 'd i g'), w('pig', '🐖', 'p i g'), w('dog', '🐕', 'd o g'),
  w('pot', '🪴', 'p o t'), w('top', '🔝', 't o p'), w('cat', '🐈', 'c a t'), w('cap', '🧢', 'c a p'), w('kit', '🧰', 'k i t'),
  w('sock', '🧦', 's o ck'), w('duck', '🦆', 'd u ck'), w('net', '🥅', 'n e t'), w('ten', '🔟', 't e n'), w('pen', '🖊️', 'p e n'),
  w('sun', '☀️', 's u n'), w('nut', '🥜', 'n u t'), w('cup', '☕', 'c u p'), w('mug', '☕', 'm u g'), w('rat', '🐀', 'r a t'),
  w('rock', '🪨', 'r o ck'), w('hat', '🎩', 'h a t'), w('hen', '🐔', 'h e n'), w('bus', '🚌', 'b u s'), w('bed', '🛏️', 'b e d'),
  w('bat', '🦇', 'b a t'), w('bug', '🐛', 'b u g'), w('fan', '🪭', 'f a n'), w('fig', '🫐', 'f i g'), w('log', '🪵', 'l o g'),
  w('leg', '🦵', 'l e g'), w('lip', '👄', 'l i p'), w('bell', '🔔', 'b e ll'), w('doll', '🪆', 'd o ll'), w('kiss', '💋', 'k i ss'),
  w('jam', '🍓', 'j a m'), w('van', '🚐', 'v a n'), w('web', '🕸️', 'w e b'), w('box', '📦', 'b o x'), w('fox', '🦊', 'f o x'),
  w('six', '6️⃣', 's i x'), w('yak', '🐃', 'y a k'), w('zip', '🤐', 'z i p'), w('buzz', '🐝', 'b u zz'), w('quack', '🦆', 'qu a ck'),
  w('chip', '🍟', 'ch i p'), w('chick', '🐤', 'ch i ck'), w('ship', '🚢', 'sh i p'), w('fish', '🐟', 'f i sh'), w('shell', '🐚', 'sh e ll'),
  w('moth', '🦋', 'm o th'), w('ring', '💍', 'r i ng'), w('king', '🤴', 'k i ng'),
  w('rain', '🌧️', 'r ai n'), w('tail', '🐒', 't ai l'), w('bee', '🐝', 'b ee'), w('feet', '🦶', 'f ee t'), w('night', '🌃', 'n igh t'),
  w('light', '💡', 'l igh t'), w('boat', '🚤', 'b oa t'), w('goat', '🐐', 'g oa t'), w('moon', '🌙', 'm oo n'), w('food', '🍲', 'f oo d'),
  w('book', '📖', 'b oo2 k'), w('foot', '🦶', 'f oo2 t'), w('car', '🚗', 'c ar'), w('farm', '🚜', 'f ar m'), w('fork', '🍴', 'f or k'),
  w('corn', '🌽', 'c or n'), w('surf', '🏄', 's ur f'), w('cow', '🐄', 'c ow'), w('coin', '🪙', 'c oi n'), w('ear', '👂', 'ear'),
  w('hair', '💇', 'h air'), w('chair', '🪑', 'ch air'),
]
