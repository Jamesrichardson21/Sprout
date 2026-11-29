// Wiggle Room (movement breaks) and Feelings Forest (naming feelings, calming down).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pic } from '../components/Pic'
import { ChoiceGame, type ChoiceRound } from '../components/ChoiceGame'
import { GameFrame } from '../components/GameFrame'
import { useChild } from '../lib/store'
import { optionCount } from '../lib/learner'
import { pick, sample, shuffle } from '../lib/random'
import { playSfx, say, sayAll, wait } from '../lib/speech'
import type { GameProps } from './types'
import { Face, type Feeling } from '../components/Face'

// ---------------------------------------------------------------------------
// Wiggle Break: copy the moves, away from the screen.
const MOVES = [
  { emoji: '🐸', text: 'Jump like a frog!', count: 5 },
  { emoji: '🌳', text: 'Stretch up tall like a tree.', count: 0 },
  { emoji: '🐘', text: 'Stomp like an elephant!', count: 6 },
  { emoji: '🐦', text: 'Flap your wings like a bird!', count: 6 },
  { emoji: '🐦', text: 'Stand on one leg like a bird.', count: 0 },
  { emoji: '🐻', text: 'Walk like a bear!', count: 5 },
  { emoji: '⭐', text: 'Do a big star jump!', count: 5 },
  { emoji: '🐰', text: 'Hop like a bunny!', count: 5 },
  { emoji: '🔝', text: 'Spin round like a spinning top, then stop.', count: 0 },
]
const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six']

export function WiggleBreak({ onDone, onExit, rounds = 4 }: GameProps) {
  const [moves] = useState(() => sample(MOVES, rounds))
  const [i, setI] = useState(0)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    const run = async () => {
      await say('Wiggle time! Stand up and copy me.')
      for (let k = 0; k < moves.length && alive.current; k++) {
        setI(k)
        const m = moves[k]
        await say(m.text)
        if (m.count) {
          for (let n = 0; n < m.count && alive.current; n++) {
            void playSfx('drum')
            await say(NUMBERS[n], { rate: 1 })
            await wait(350)
          }
        } else {
          await wait(4000)
        }
      }
      if (alive.current) {
        await say('Great moving! Now sit down nicely.')
        onDone()
      }
    }
    void run()
    return () => {
      alive.current = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const m = moves[i]
  return (
    <GameFrame title="Wiggle Time" emoji="💃" onExit={onExit} round={i} rounds={moves.length}>
      <div className="wiggle">
        <span className="wiggle-emoji" aria-hidden="true"><Pic e={m.emoji} /></span>
        <p className="wiggle-text">{m.text}</p>
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Feelings Faces: name the feeling.
const FEELINGS = [
  { id: 'happy', emoji: '😀', story: 'You got a big hug from your grandma.' },
  { id: 'sad', emoji: '😢', story: 'Your balloon floated away.' },
  { id: 'cross', emoji: '😠', story: 'Someone knocked your tower down on purpose.' },
  { id: 'scared', emoji: '😨', story: 'There was a loud thunderstorm.' },
  { id: 'surprised', emoji: '😲', story: 'A present appeared on your bed!' },
  { id: 'tired', emoji: '🥱', story: 'It was very late and past bedtime.' },
]

export function FeelingsFaces({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const last = useRef('')
  const makeRound = useCallback((): ChoiceRound => {
    const pool = p.age === 3 ? FEELINGS.slice(0, 4) : FEELINGS
    const target = pick(pool.filter((f) => f.id !== last.current))
    last.current = target.id
    const n = Math.min(optionCount(p.age, p.skills['feel:faces']?.score ?? 0), pool.length)
    const useStory = p.age >= 4 && Math.random() < 0.5
    const others = sample(pool.filter((f) => f.id !== target.id), n - 1)
    return {
      skill: 'feel:faces',
      answer: target.id,
      options: shuffle([target, ...others]).map((f) => ({ id: f.id, label: f.id, view: <span className="pic face"><Face feeling={f.id as Feeling} /></span> })),
      prompt: () => (useStory ? sayAll([target.story, 'How might you feel?']) : say(`Which face is ${target.id}?`)),
      promptView: <div className="speech-bubble">{useStory ? target.story : `Which face is ${target.id}?`}</div>,
      afterCorrect: () => say(`That face looks ${target.id}. It's OK to feel ${target.id}.`),
    }
  }, [p])
  return <ChoiceGame game="feelings-faces" title="Feelings Faces" emoji="😊" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

// ---------------------------------------------------------------------------
// Bubble Breathing: a calm-down tool. Breathe in as the bubble grows, out as it shrinks.
export function BubbleBreathing({ onDone, onExit }: GameProps) {
  const [phase, setPhase] = useState<'in' | 'out'>('in')
  const [count, setCount] = useState(0)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    const run = async () => {
      await say("Let's do bubble breathing.")
      for (let k = 0; k < 4 && alive.current; k++) {
        setCount(k + 1)
        setPhase('in')
        void playSfx('whoosh', 0.5)
        await say('Breathe in', { rate: 0.7 })
        await wait(2500)
        setPhase('out')
        await say('and blow out slowly', { rate: 0.7 })
        await wait(3000)
      }
      if (alive.current) {
        await say('Well done. You feel calm and ready.')
        onDone()
      }
    }
    void run()
    return () => {
      alive.current = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <GameFrame title="Bubble Breathing" emoji="🫧" onExit={onExit} round={count - 1} rounds={4}>
      <div className="breathe">
        <div className={`bubble bubble-${phase}`} />
        <p className="wiggle-text">{phase === 'in' ? 'Breathe in…' : 'Blow out slowly…'}</p>
      </div>
    </GameFrame>
  )
}
