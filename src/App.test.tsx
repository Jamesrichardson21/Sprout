import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App'
import { buildSession } from './screens/Session'
import { newProfile } from './lib/profile'
import { GAMES } from './games/registry'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('app', () => {
  it('walks a grown-up through setting up a child and reaches the home map', () => {
    render(<App />)
    fireEvent.click(screen.getByText(/Set up a child/))
    fireEvent.change(screen.getByPlaceholderText('e.g. Mia'), { target: { value: 'Mia' } })
    fireEvent.click(screen.getByText("✅ Let's play"))
    expect(screen.getByText("▶ Today's Path")).toBeTruthy()
    expect(screen.getByLabelText('Sound Garden')).toBeTruthy()
    expect(screen.getByLabelText('Story Tree, coming soon')).toBeTruthy()
  })

  it('opens every game for every age and stage without crashing', () => {
    for (const [age, stage] of [[3, null], [4, null], [5, null], [4, 3], [5, 3]] as const) {
      const p = newProfile('Test', age, { colour: '#6cc04a', eyes: 2, horns: false, mouth: 'smile' })
      if (stage !== null) p.phonicsStage = stage
      localStorage.setItem('sprout:data:v1', JSON.stringify({ version: 1, profiles: [p] }))
      for (const g of GAMES) {
        render(<App />)
        fireEvent.click(screen.getByText('Test'))
        fireEvent.click(screen.getByLabelText(g.world === 'sound' ? 'Sound Garden' : g.world === 'number' ? 'Number Town' : g.world === 'mark' ? 'Mark Makers' : g.world === 'wiggle' ? 'Wiggle Room' : 'Feelings Forest'))
        fireEvent.click(screen.getByLabelText(g.title))
        expect(screen.getByLabelText('Home'), `${g.id} at age ${age}`).toBeTruthy()
        expect(screen.queryByText(/unlock this game|Learn a few sounds first/), `${g.id} is playable at age ${age}`).toBeNull()
        cleanup()
      }
    }
  })

  it('builds a session that starts with hello and ends with goodbye', () => {
    const p = newProfile('Kit', 4, { colour: '#6cc04a', eyes: 2, horns: false, mouth: 'smile' })
    const steps = buildSession(p)
    expect(steps[0].kind).toBe('hello')
    expect(steps.at(-1)!.kind).toBe('bye')
    expect(steps.some((s) => s.kind === 'learn')).toBe(true)
    const three = buildSession(newProfile('Tot', 3, p.monster))
    expect(three.some((s) => s.kind === 'learn')).toBe(false)
  })
})
