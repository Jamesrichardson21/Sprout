// "Say it" games: the child says a sound or reads a word out loud.
//
// With a microphone, the app records the child, plays them back next to the
// model, and (for whole words, if allowed) checks with speech recognition.
// Without one (or inside a page that blocks the microphone) a grown-up
// listens and taps "Yes!" or "Try again" instead.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GameFrame } from '../components/GameFrame'
import { BlendSlider } from '../components/BlendSlider'
import { Burst } from '../components/Burst'
import { Pic } from '../components/Pic'
import { useChild, useStore } from '../lib/store'
import { SOUND_BY_ID } from '../data/sounds'
import { pickPractice, soundSkill, unlockedSounds, unlockedWords } from '../lib/curriculum'
import { pick, PRAISE } from '../lib/random'
import { playBlob, playSfx, playSound, say, wait } from '../lib/speech'
import { MicError, canRecognise, heardWord, micState, recognise, recordClip } from '../lib/voice'
import type { GameProps } from './types'

type Phase = 'model' | 'ready' | 'listening' | 'judge' | 'done'

function MicButton({ phase, level, onPress, label }: { phase: Phase; level: number; onPress: () => void; label: string }) {
  return (
    <button className={`mic-btn ${phase === 'listening' ? 'mic-on' : ''}`} onClick={onPress} disabled={phase === 'listening' || phase === 'model'} aria-label={label} style={{ ['--level' as string]: level }}>
      <span className="mic-ring" />
      🎤
    </button>
  )
}

function useMic() {
  const [available] = useState(() => micState() === 'ok')
  const [denied, setDenied] = useState(false)
  const [level, setLevel] = useState(0)
  const record = useCallback(async (): Promise<Blob | null> => {
    if (!available || denied) return null
    try {
      return await recordClip({ onLevel: setLevel })
    } catch (e) {
      if (e instanceof MicError) setDenied(true)
      return null
    } finally {
      setLevel(0)
    }
  }, [available, denied])
  return { mic: available && !denied, level, record }
}

function JudgeButtons({ onYes, onAgain }: { onYes: () => void; onAgain: () => void }) {
  return (
    <div className="judge">
      <button className="judge-btn judge-yes" onClick={onYes} aria-label="Yes, that was right">
        👍 <span>Yes!</span>
      </button>
      <button className="judge-btn" onClick={onAgain} aria-label="Try again">
        🔁 <span>Again</span>
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Say the Sound
export function SaySound({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const pool = useMemo(() => unlockedSounds(p), [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const { mic, level, record: rec } = useMic()
  const [index, setIndex] = useState(0)
  const last = useRef<string | undefined>(undefined)
  const choose = useCallback(() => {
    const s = pickPractice(pool, (x) => soundSkill(x.id), p, pool.find((x) => x.id === last.current))
    last.current = s?.id
    return s
  }, [pool, p])
  const [sound, setSound] = useState(choose)
  const [phase, setPhase] = useState<Phase>('model')
  const [tries, setTries] = useState(0)
  const clip = useRef<Blob | null>(null)

  const model = useCallback(async () => {
    if (!sound) return
    setPhase('model')
    await say('Listen.')
    await playSound(sound.id)
    await wait(200)
    await say(mic ? 'Now you say it! Tap the microphone.' : 'Now you say it, out loud!')
    setPhase(mic ? 'ready' : 'judge')
  }, [sound, mic])

  useEffect(() => {
    const t = setTimeout(() => void model(), 300)
    return () => clearTimeout(t)
  }, [model])

  if (!sound) {
    return (
      <GameFrame title="Say the Sound" emoji="🎤" onExit={onExit}>
        <p className="empty-note">Learn a few sounds first, then come back to say them!</p>
      </GameFrame>
    )
  }

  const listen = async () => {
    setPhase('listening')
    clip.current = await rec()
    if (clip.current) {
      await say('That was you.')
      await playBlob(clip.current)
      await wait(300)
      await say('This is me.')
      await playSound(sound.id)
      await say('Did it sound the same?')
    }
    setPhase('judge')
  }

  const judge = async (right: boolean) => {
    if (tries === 0) record(soundSkill(sound.id), right, false, 'say-sound')
    if (!right) {
      setTries((t) => t + 1)
      void playSfx('tryagain')
      await say("Let's try again.")
      return model()
    }
    setPhase('done')
    void playSfx('correct')
    await say(pick(PRAISE))
    await wait(500)
    if (index + 1 >= rounds) return onDone()
    setIndex(index + 1)
    setTries(0)
    setSound(choose())
  }

  return (
    <GameFrame title="Say the Sound" emoji="🎤" onExit={onExit} onReplay={() => void model()} round={index} rounds={rounds}>
      <div className="say-card">
        <button className="sc-grapheme" onClick={() => void playSound(sound.id)} aria-label={`Hear ${sound.grapheme}`}>
          {sound.grapheme}
        </button>
        <span className="pic pic-big">
          <Pic e={sound.emoji} label={sound.keyword} />
        </span>
        {phase === 'done' && <Burst />}
      </div>
      {mic && phase !== 'judge' && phase !== 'done' && <MicButton phase={phase} level={level} onPress={() => void listen()} label="Record me saying it" />}
      {phase === 'judge' && (
        <>
          {!mic && <p className="grown-up-note">Grown-up: did it sound right?</p>}
          <JudgeButtons onYes={() => void judge(true)} onAgain={() => void judge(false)} />
        </>
      )}
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Read it Aloud
export function ReadAloud({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const words = useMemo(() => unlockedWords(p), [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const { mic, level, record: rec } = useMic()
  const [auto, setAuto] = useState(false)
  const mode = p.settings.speech ?? 'device'
  useEffect(() => {
    void canRecognise(mode, p.settings.accent).then(setAuto)
  }, [mode, p.settings.accent])

  const [index, setIndex] = useState(0)
  const [word, setWord] = useState(() => pick(words))
  const [phase, setPhase] = useState<Phase>('ready')
  const [help, setHelp] = useState(false)
  const [tries, setTries] = useState(0)

  const intro = useCallback(() => say(mic || auto ? 'Read the word to me. Tap the microphone.' : 'Read the word out loud.'), [mic, auto])
  useEffect(() => {
    setPhase(mic || auto ? 'ready' : 'judge')
    const t = setTimeout(() => void intro(), 300)
    return () => clearTimeout(t)
  }, [word, intro, mic, auto])

  if (!word) {
    return (
      <GameFrame title="Read it Aloud" emoji="📖" onExit={onExit}>
        <p className="empty-note">Learn a few more sounds to unlock this game!</p>
      </GameFrame>
    )
  }

  const succeed = async () => {
    setPhase('done')
    void playSfx('correct')
    await say(word.word)
    await say('Brilliant reading!')
    await wait(500)
    if (index + 1 >= rounds) return onDone()
    setIndex(index + 1)
    setHelp(false)
    setTries(0)
    setWord(pick(words.filter((w) => w.word !== word.word)) ?? word)
  }

  const miss = async () => {
    setTries((t) => t + 1)
    void playSfx('tryagain')
    setHelp(true)
    await say("Let's sound it out together.")
    setPhase(mic || auto ? 'ready' : 'judge')
  }

  const listen = async () => {
    setPhase('listening')
    if (auto) {
      const heard = await recognise(mode, p.settings.accent)
      const right = heardWord(heard, word.word)
      if (tries === 0) record('read:aloud', right, false, 'read-aloud')
      return right ? succeed() : miss()
    }
    const clip = await rec()
    if (clip) {
      await say('That was you.')
      await playBlob(clip)
    }
    setPhase('judge')
  }

  const judge = async (right: boolean) => {
    if (tries === 0) record('read:aloud', right, false, 'read-aloud')
    return right ? succeed() : miss()
  }

  return (
    <GameFrame title="Read it Aloud" emoji="📖" onExit={onExit} onReplay={() => void intro()} round={index} rounds={rounds}>
      {help ? (
        <BlendSlider key={word.word} sounds={word.sounds} word={word.word} />
      ) : (
        <div className="read-word" aria-label={`Word: ${word.word}`}>
          {word.sounds.map((id, i) => (
            <span key={i}>{SOUND_BY_ID[id].grapheme}</span>
          ))}
        </div>
      )}
      {phase === 'done' && (
        <span className="pic pic-big">
          <Pic e={word.emoji} label={word.word} />
          <Burst />
        </span>
      )}
      {(mic || auto) && (phase === 'ready' || phase === 'listening') && <MicButton phase={phase} level={level} onPress={() => void listen()} label="Read it to me" />}
      {phase === 'judge' && (
        <>
          {!auto && <p className="grown-up-note">Grown-up: did they read “{word.word}”?</p>}
          <JudgeButtons onYes={() => void judge(true)} onAgain={() => void judge(false)} />
        </>
      )}
    </GameFrame>
  )
}
