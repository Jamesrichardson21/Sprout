// Logic behind the new games: route finding, picture cards and file names.
import { describe, expect, it } from 'vitest'
import { shortestPath } from './space'
import { pictureCards } from './phonics'
import { SOUND_BY_ID } from '../data/sounds'
import { ALIEN_WORDS, BLEND_WORDS } from '../data/words'
import { fileSlug, heardWord } from '../lib/voice'

describe('Bus Directions', () => {
  it('finds the shortest route around trees', () => {
    expect(shortestPath({ cols: 3, rows: 3, bus: [0, 0], stop: [2, 0], trees: [] })).toBe(2)
    // a wall of trees in the middle column, except the bottom
    expect(shortestPath({ cols: 3, rows: 3, bus: [0, 0], stop: [2, 0], trees: [[1, 0], [1, 1]] })).toBe(6)
  })
})

describe('Picture Cards', () => {
  const cards = pictureCards()
  it('shows the letters that start each picture word (ch for chair)', () => {
    expect(cards.length).toBeGreaterThan(40)
    for (const c of cards) expect(c.word.startsWith(SOUND_BY_ID[c.sound].grapheme), c.word).toBe(true)
    expect(cards.find((c) => c.word === 'chair')?.sound).toBe('ch')
  })
  it('has no duplicate cards', () => {
    expect(new Set(cards.map((c) => c.word)).size).toBe(cards.length)
  })
})

describe('Silly or Real', () => {
  it('never uses a real word as an alien word', () => {
    const real = new Set(BLEND_WORDS.map((w) => w.word))
    for (const w of ALIEN_WORDS) {
      expect(real.has(w.word), w.word).toBe(false)
      for (const id of w.sounds) expect(SOUND_BY_ID[id], `${w.word} -> ${id}`).toBeDefined()
    }
  })
})

describe('My voice', () => {
  it('names recording files simply', () => {
    expect(fileSlug('phoneme:sh')).toBe('sound-sh')
    expect(fileSlug('alien mip')).toBe('alien-mip')
    expect(fileSlug("let's trace the letter a")).toBe('lets-trace-the-letter-a')
  })
  it('accepts sound-alike answers when checking reading', () => {
    expect(heardWord(['cat'], 'cat')).toBe(true)
    expect(heardWord(['the cat'], 'cat')).toBe(true)
    expect(heardWord(['dog'], 'cat')).toBe(false)
  })
})
