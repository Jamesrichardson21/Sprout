import { describe, expect, it } from 'vitest'
import { norm } from './norm'
import { dataLines, spokenAction } from './lines'

describe('audio lines', () => {
  it('normalises lines so code and recordings agree', () => {
    expect(norm('Find number 7.')).toBe('find number seven')
    expect(norm("Let’s trace the letter a.")).toBe("let's trace the letter a")
    expect(norm('Sound Garden. Pick a game!')).toBe('sound garden pick a game')
  })

  it('records the templated lines the games speak', () => {
    const keys = new Set(dataLines().map(norm))
    for (const line of ['Which face is happy?', 'three and two make five', 'How many more to make ten?', "It's a heart!", 'The cow says moo, moo!', 'as in snake', 'Find the word they.', 'Which shape has five sides?', 'What comes before twenty?', 'Hop three more. Where will bunny land?'])
      expect(keys.has(norm(line)), line).toBe(true)
  })

  it('never asks the voice to read letter strings like "sss"', () => {
    expect(spokenAction('Wiggle your hand like a snake: sss!')).toBe('Wiggle your hand like a snake')
  })
})
