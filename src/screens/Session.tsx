// Today's Path: the daily session shape from the spec.
// Hello -> warm-up -> learn -> play -> move -> goodbye, ending on purpose.

import { useEffect, useMemo, useState } from 'react'
import { Monster } from '../components/Monster'
import { useChild, useStore } from '../lib/store'
import { GAME_BY_ID } from '../games/registry'
import { SoundCardView } from '../games/sound'
import { TraceGame, sessionTraceKind } from '../games/mark'
import { nextNewSound } from '../lib/curriculum'
import { pick } from '../lib/random'
import { playSfx, say, sayAll } from '../lib/speech'
import { MISSIONS } from '../data/missions'
import type { Profile } from '../lib/profile'
import { SOUND_BY_ID } from '../data/sounds'

type Step =
  | { kind: 'hello' }
  | { kind: 'learn'; soundId: string }
  | { kind: 'game'; gameId: string; rounds: number; focus?: string }
  | { kind: 'trace'; traceKind: ReturnType<typeof sessionTraceKind>; rounds: number }
  | { kind: 'bye' }

export function buildSession(p: Profile): Step[] {
  const steps: Step[] = [{ kind: 'hello' }]
  const mins = p.settings.sessionMinutes
  const odd = p.sessionsCompleted % 2 === 1
  if (p.phonicsStage === 0) {
    steps.push({ kind: 'game', gameId: 'safari', rounds: 3 })
    steps.push({ kind: 'game', gameId: odd ? 'rhyme-pairs' : 'robot-talk', rounds: 3 })
    steps.push({ kind: 'game', gameId: 'sound-to-picture', rounds: 3 })
  } else {
    const sound = nextNewSound(p)
    steps.push({ kind: 'game', gameId: 'sound-to-letter', rounds: 3 })
    if (sound) {
      steps.push({ kind: 'learn', soundId: sound.id })
      steps.push({ kind: 'game', gameId: 'sound-to-picture', rounds: 3, focus: sound.id })
    }
  }
  steps.push({ kind: 'game', gameId: odd ? 'flash-peek' : 'count-critters', rounds: 3 })
  if (mins >= 15) steps.push({ kind: 'trace', traceKind: sessionTraceKind(p.phonicsStage, p.age), rounds: 2 })
  steps.push({ kind: 'game', gameId: 'wiggle', rounds: mins >= 15 ? 3 : 2 })
  if (mins >= 20) steps.push({ kind: 'game', gameId: p.phonicsStage >= 1 && p.age >= 5 ? 'sound-train' : 'more-or-fewer', rounds: 3 })
  steps.push({ kind: 'bye' })
  return steps
}

export function Session({ onExit }: { onExit: () => void }) {
  const p = useChild()
  const { updateProfile } = useStore()
  const steps = useMemo(() => buildSession(p), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const next = () => setI((k) => Math.min(k + 1, steps.length - 1))
  const step = steps[i]

  const finish = () => {
    updateProfile(p.id, (x) => ({ ...x, stickers: x.stickers + 1, sessionsCompleted: x.sessionsCompleted + 1 }))
    onExit()
  }

  const progress = (
    <div className="path-progress" aria-label={`Step ${i + 1} of ${steps.length}`}>
      {steps.map((_, k) => (
        <span key={k} className={`path-stone ${k < i ? 'stone-done' : k === i ? 'stone-now' : ''}`} />
      ))}
    </div>
  )

  let body
  switch (step.kind) {
    case 'hello':
      body = <Hello onNext={next} />
      break
    case 'learn':
      body = (
        <div className="screen">
          <h1 className="screen-title">New sound!</h1>
          <SoundCardView sound={SOUND_BY_ID[step.soundId]} onNext={next} />
        </div>
      )
      break
    case 'game': {
      const G = GAME_BY_ID[step.gameId]
      body = G && G.available(p) ? <G.component key={i} rounds={step.rounds} focus={step.focus} onDone={next} onExit={onExit} /> : <Skip onSkip={next} />
      break
    }
    case 'trace':
      body = <TraceGame key={i} kind={step.traceKind} rounds={step.rounds} onDone={next} onExit={onExit} />
      break
    case 'bye':
      body = <Bye onDone={finish} />
      break
  }
  return (
    <div className="session">
      {progress}
      {body}
    </div>
  )
}

function Skip({ onSkip }: { onSkip: () => void }) {
  useEffect(() => {
    onSkip()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

function Hello({ onNext }: { onNext: () => void }) {
  const p = useChild()
  const sound = p.phonicsStage > 0 ? nextNewSound(p) : undefined
  useEffect(() => {
    const t = setTimeout(() => void sayAll(['Hello', p.name, "Let's go on today's path.", 'Tap the arrow when you are ready.']), 300)
    return () => clearTimeout(t)
  }, [p.name])
  return (
    <div className="screen well-done">
      <Monster look={p.monster} size={200} mood="cheer" />
      <h1 className="screen-title">Hello, {p.name}!</h1>
      {sound && (
        <p className="lead">
          Today's sound: <span className="grapheme">{sound.grapheme}</span> {sound.emoji}
        </p>
      )}
      <button className="big-btn" onClick={onNext} aria-label="Start">
        ➡️
      </button>
    </div>
  )
}

function Bye({ onDone }: { onDone: () => void }) {
  const p = useChild()
  const [mission] = useState(() => pick(MISSIONS))
  useEffect(() => {
    void playSfx('fanfare')
    void sayAll(['Brilliant work today!', 'Here is a sticker for you.', "Your monster is sleepy now. Let's play again tomorrow!"])
  }, [p.name])
  return (
    <div className="screen well-done">
      <Monster look={p.monster} size={180} mood="sleepy" />
      <h1 className="screen-title">⭐ Sticker for you!</h1>
      <div className="mission">
        <strong>Go Do (for grown-ups):</strong> {mission}
      </div>
      <button
        className="big-btn"
        onClick={() => {
          void say('Bye bye!')
          onDone()
        }}
      >
        👋 Bye for now
      </button>
    </div>
  )
}
