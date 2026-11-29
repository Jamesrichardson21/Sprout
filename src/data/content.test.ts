// Content integrity: catches broken curriculum data before it reaches a child.
import { describe, expect, it } from 'vitest'
import { SOUNDS, SOUND_BY_ID, MAX_SET } from './sounds'
import { PICTURES, RHYME_FAMILIES, SAFARI, picturesWithSound } from './pictures'
import { ALIEN_WORDS, BLEND_WORDS } from './words'
import clipart from '../../tools/clipart-map.json'
import { ALL_SHAPES, DIGITS, LETTERS, PICTURE_SHAPES } from './tracing'

describe('curriculum content', () => {
  it('has unique sound ids and every set from 1 to 12', () => {
    expect(new Set(SOUNDS.map((s) => s.id)).size).toBe(SOUNDS.length)
    for (let set = 1; set <= MAX_SET; set++) expect(SOUNDS.some((s) => s.set === set)).toBe(true)
  })

  it('follows the Phase 2 order s a t p first', () => {
    expect(SOUNDS.slice(0, 4).map((s) => s.id)).toEqual(['s', 'a', 't', 'p'])
  })

  it('only tags pictures with real sounds', () => {
    for (const pic of PICTURES) for (const id of Object.keys(pic.sounds)) expect(SOUND_BY_ID[id], `${pic.word} -> ${id}`).toBeDefined()
  })

  it('gives every Phase 2 sound at least one picture at its usual position', () => {
    for (const s of SOUNDS.filter((x) => x.set <= 5)) expect(picturesWithSound(s.id, s.position).length, s.id).toBeGreaterThan(0)
  })

  it('builds every blend word from real sounds', () => {
    for (const w of BLEND_WORDS) for (const id of w.sounds) expect(SOUND_BY_ID[id], `${w.word} -> ${id}`).toBeDefined()
  })

  it('has a tracing path for every lower-case letter and digit', () => {
    expect(LETTERS.map((l) => l.label).sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz')
    expect(DIGITS.map((d) => d.label).join('')).toBe('0123456789')
    expect(PICTURE_SHAPES.length).toBeGreaterThanOrEqual(10)
  })

  it('keeps every tracing point inside the 100 x 100 box', () => {
    for (const shape of ALL_SHAPES)
      for (const stroke of shape.strokes) {
        expect(stroke.length, shape.id).toBeGreaterThan(1)
        for (const [x, y] of stroke) {
          expect(x, shape.id).toBeGreaterThanOrEqual(0)
          expect(x, shape.id).toBeLessThanOrEqual(100)
          expect(y, shape.id).toBeGreaterThanOrEqual(0)
          expect(y, shape.id).toBeLessThanOrEqual(100)
        }
      }
  })

  it('has a cartoon picture (not an emoji) for every picture children are shown', () => {
    const drawn = new Set(Object.keys(clipart))
    const strip = (e: string) => e.replace(/\uFE0F/g, '')
    const has = (e: string) => drawn.has(e) || drawn.has(strip(e)) || [...drawn].some((d) => strip(d) === strip(e))
    const shown = [
      ...SOUNDS.map((s) => [s.keyword, s.emoji]),
      ...PICTURES.map((p) => [p.word, p.emoji]),
      ...BLEND_WORDS.map((w) => [w.word, w.emoji]),
      ...SAFARI.map((s) => [s.thing, s.emoji]),
      ...RHYME_FAMILIES.flat().map((c) => [c.word, c.emoji]),
    ]
    for (const [word, e] of shown) expect(has(e), `${word} ${e}`).toBe(true)
    expect(ALIEN_WORDS.every((w) => has(w.emoji))).toBe(true)
  })
})
