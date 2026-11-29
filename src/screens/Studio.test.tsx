import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { VoiceStudio } from './Studio'

describe('My voice studio', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('lists the clips to record by kind and searches them', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => [
          { key: 'phoneme:sh', text: 'sh', kind: 'sound', file: 'sound-sh', hint: 'the pure sound in “sheep”' },
          { key: 'chair', text: 'chair', kind: 'picture', file: 'chair' },
          { key: 'well done', text: 'Well done!', kind: 'phrase', file: 'well-done' },
        ],
      })),
    )
    render(<VoiceStudio />)
    expect(await screen.findByText('sh')).toBeTruthy()
    expect(screen.getByText('sound-sh')).toBeTruthy()
    expect(screen.queryByText('chair')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: /Picture words/ }))
    expect(screen.getAllByText('chair').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByPlaceholderText(/Find a word/), { target: { value: 'well' } })
    expect(screen.getByText('Well done!')).toBeTruthy()
  })
})
