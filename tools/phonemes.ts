// Pure-sound targets for each phonics sound, as IPA (British RP) fed straight
// to the voice model so it can't spell the letters out ("sss" -> "ess ess ess").
// Single consonant symbols give the cleanest result from this model; stretchy
// sounds (s, m, f ...) are then slowed down by the renderer to hold them.

export const PHONEME_IPA: Record<string, string> = {
  s: 's', a: 'ˈæ', t: 't', p: 'p',
  i: 'ˈɪ', n: 'n', m: 'm', d: 'd',
  g: 'ɡ', o: 'ˈɒ', c: 'k', k: 'k',
  ck: 'k', e: 'ˈɛ', u: 'ˈʌ', r: 'ɹ',
  h: 'h', b: 'b', f: 'f', ff: 'f', l: 'l', ll: 'l', ss: 's',
  j: 'dʒ', v: 'v', w: 'w', x: 'ks',
  y: 'j', z: 'z', zz: 'z', qu: 'kw',
  ch: 'tʃ', sh: 'ʃ', th: 'θ', ng: 'ŋ',
  ai: 'ˈeɪ', ee: 'ˈiː', igh: 'ˈaɪ', oa: 'ˈəʊ',
  oo: 'ˈuː', oo2: 'ˈʊ', ar: 'ˈɑː', or: 'ˈɔː',
  ur: 'ˈɜː', ow: 'ˈaʊ', oi: 'ˈɔɪ', ear: 'ˈɪə',
  air: 'ˈeə', ure: 'ˈʊə', er: 'ə',
}
