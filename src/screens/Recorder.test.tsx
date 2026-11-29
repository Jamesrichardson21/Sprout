import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

// A pretend microphone and store, so the guided recorder can be walked through.
const saved = new Map<string, Blob>()
vi.mock('../lib/voice', () => ({
  MicError: class extends Error {},
  micState: () => 'ok',
  recordClip: vi.fn(async () => new Blob(['x'], { type: 'audio/wav' })),
  tidyClip: vi.fn(async (b: Blob) => b),
  allRecordings: vi.fn(async () => new Map(saved)),
  saveRecording: vi.fn(async (k: string, b: Blob) => void saved.set(k, b)),
  deleteRecording: vi.fn(async (k: string) => void saved.delete(k)),
}))

import { VoiceStudio } from './Studio'

describe('My voice recorder', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('records letter sounds one by one, right in the app', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => [
          { key: 'phoneme:s', text: 's', kind: 'sound', file: 'sound-s', hint: 'the pure sound in “snake”' },
          { key: 'phoneme:a', text: 'a', kind: 'sound', file: 'sound-a', hint: 'the pure sound in “apple”' },
        ],
      })),
    )
    render(<VoiceStudio />)
    fireEvent.click(await screen.findByText(/Record the letter sounds one by one/))
    expect(screen.getByText('1 of 2')).toBeTruthy()
    fireEvent.click(screen.getByText('Tap, then say it'))
    fireEvent.click(await screen.findByText('✓ Keep, next'))
    await waitFor(() => expect(screen.getByText('2 of 2')).toBeTruthy())
    expect(saved.has('phoneme:s')).toBe(true)
    expect(screen.queryByText(/Add files/)).toBeTruthy() // only inside "Other ways"
  })
})
