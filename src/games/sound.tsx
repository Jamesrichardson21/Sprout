// Sound Garden: listening, sound cards, sound <-> picture <-> letter matching and blending.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../components/Pic'
import { ChoiceGame, type ChoiceRound } from '../components/ChoiceGame'
import { cheer } from '../lib/cheer'
import { GameFrame } from '../components/GameFrame'
import { Burst } from '../components/Burst'
import { useChild, useStore } from '../lib/store'
import { SOUNDS, SOUND_BY_ID, type SoundCard } from '../data/sounds'
import { CLEAR_PICTURES, RHYME_FAMILIES, SAFARI, picturesWithSound, spokenNoise, type Picture } from '../data/pictures'
import { BLEND_WORDS, type BlendWord } from '../data/words'
import { pickPractice, playMatchable, playSounds, playWords, soundSkill, soundsLike, unlockedSounds } from '../lib/curriculum'
import { cardState, optionCount } from '../lib/learner'
import { pick, sample, shuffle } from '../lib/random'
import { playSegmented, playSfx, playSound, say, sayAll, wait } from '../lib/speech'
import type { Profile } from '../lib/profile'
import type { GameProps } from './types'
import { spokenAction } from '../audio/lines'

const Emoji = ({ e, big }: { e: string; big?: boolean }) => <span className={big ? 'pic pic-big' : 'pic'}><Pic e={e} /></span>

/** Stage 0 "listening" sounds: long, easy-to-hear sounds for alliteration games. */
const TUNE_IN_SOUNDS = ['s', 'm', 'n', 'f', 'sh', 'b', 'p', 'd']

function practicePool(p: Profile): SoundCard[] {
  if (p.phonicsStage === 0) return SOUNDS.filter((s) => TUNE_IN_SOUNDS.includes(s.id))
  return playMatchable(p)
}

function distractorPictures(target: SoundCard, n: number, p: Profile): Picture[] {
  const like = new Set(soundsLike(target.id))
  const known = new Set(unlockedSounds(p).map((s) => s.id))
  const clean = CLEAR_PICTURES.filter((x) => !Object.keys(x.sounds).some((id) => like.has(id)))
  const preferred = clean.filter((x) => Object.keys(x.sounds).some((id) => known.has(id)))
  return sample(preferred.length >= n ? preferred : clean, n)
}

function positionWords(pos: SoundCard['position']): string {
  return pos === 'start' ? 'Which one starts with' : pos === 'end' ? 'Which one ends with' : 'Which one has this sound in it?'
}

// ---------------------------------------------------------------------------
// Stage 0: Sound Safari — who makes this sound?
export function SoundSafari({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const last = useRef<string>('')
  const makeRound = useCallback(
    (): ChoiceRound => {
      const n = optionCount(p.age, p.skills['tunein:safari']?.score ?? 0)
      const target = pick(SAFARI.filter((s) => s.thing !== last.current))
      last.current = target.thing
      const others = sample(SAFARI.filter((s) => s.thing !== target.thing), n - 1)
      return {
        skill: 'tunein:safari',
        answer: target.thing,
        options: shuffle([target, ...others]).map((s) => ({ id: s.thing, label: s.thing, view: <Emoji e={s.emoji} /> })),
        prompt: () => say(`Who says ${spokenNoise(target)}?`),
        promptView: (
          <button className="sound-bubble" onClick={() => void say(`Who says ${spokenNoise(target)}?`)} aria-label="Hear it again">
            🔊 <span className="noise-word">“{target.noise}”</span>
          </button>
        ),
        teach: () => say(`The ${target.thing} says ${spokenNoise(target)}!`),
      }
    },
    [p],
  )
  return <ChoiceGame game="safari" title="Sound Safari" emoji="🦁" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

// ---------------------------------------------------------------------------
// Sound to Picture: hear a sound, find the picture with it.
export function SoundToPicture({ onDone, onExit, rounds = 5, focus }: GameProps) {
  const p = useChild()
  const last = useRef<SoundCard | undefined>(undefined)
  const showLetter = p.phonicsStage > 0
  const makeRound = useCallback((): ChoiceRound | null => {
    const pool = practicePool(p)
    const target = (focus && SOUND_BY_ID[focus]) || pickPractice(pool, (s) => soundSkill(s.id), p, last.current)
    if (!target) return null
    last.current = target
    const answers = picturesWithSound(target.id, target.position)
    if (!answers.length) return null
    const answer = pick(answers)
    const n = optionCount(p.age, p.skills[soundSkill(target.id)]?.score ?? 0)
    const options = shuffle([answer, ...distractorPictures(target, n - 1, p)])
    return {
      skill: soundSkill(target.id),
      answer: answer.word,
      options: options.map((x) => ({ id: x.word, label: x.word, view: <Emoji e={x.emoji} /> })),
      prompt: async () => {
        await say(positionWords(target.position))
        await wait(150)
        await playSound(target.id)
      },
      promptView: (
        <button className="sound-bubble" onClick={() => void playSound(target.id)} aria-label="Hear the sound">
          🔊 {showLetter && <span className="grapheme">{target.grapheme}</span>}
        </button>
      ),
      teach: () => say(answer.word),
    }
  }, [p, focus, showLetter])
  return <ChoiceGame game="sound-to-picture" title="Sound to Picture" emoji="👂" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

// ---------------------------------------------------------------------------
// Picture to Sound: see a picture, pick its sound card.
export function PictureToSound({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const last = useRef<SoundCard | undefined>(undefined)
  const makeRound = useCallback((): ChoiceRound | null => {
    const pool = playMatchable(p)
    const target = pickPractice(pool, (s) => soundSkill(s.id), p, last.current)
    if (!target) return null
    last.current = target
    const pic = pick(picturesWithSound(target.id, target.position))
    const n = optionCount(p.age, p.skills[soundSkill(target.id)]?.score ?? 0)
    const like = new Set(soundsLike(target.id))
    const seen = new Set<string>([target.grapheme])
    const others = shuffle(pool.filter((s) => !like.has(s.id) && !pic.sounds[s.id]))
      .filter((s) => (seen.has(s.grapheme) ? false : (seen.add(s.grapheme), true)))
      .slice(0, n - 1)
    return {
      skill: soundSkill(target.id),
      answer: target.id,
      options: shuffle([target, ...others]).map((s) => ({
        id: s.id,
        label: s.grapheme,
        view: <span className="grapheme grapheme-option">{s.grapheme}</span>,
        preview: () => void playSound(s.id),
      })),
      prompt: () => sayAll([pic.word, target.position === 'start' ? 'What sound does it start with?' : target.position === 'end' ? 'What sound does it end with?' : 'Which sound can you hear in the middle?']),
      promptView: <Emoji e={pic.emoji} big />,
      teach: async () => {
        await playSound(target.id)
        await say(pic.word)
      },
    }
  }, [p])
  return <ChoiceGame game="picture-to-sound" title="Picture to Sound" emoji="🖼️" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-letters" />
}

// ---------------------------------------------------------------------------
// Sound to Letter: hear a sound, tap the sound card.
export function SoundToLetter({ onDone, onExit, rounds = 5, focus }: GameProps) {
  const p = useChild()
  const last = useRef<SoundCard | undefined>(undefined)
  const makeRound = useCallback((): ChoiceRound | null => {
    // A focus like "b|d" practises a mixed-up pair: only those two are offered.
    const pair = focus?.includes('|') ? focus.split('|').map((id) => SOUND_BY_ID[id]).filter(Boolean) : null
    const pool = pair ?? playSounds(p)
    const target = pair
      ? pair.length > 1 && last.current && Math.random() < 0.65 ? pair.find((x) => x !== last.current) : pick(pair)
      : (focus && SOUND_BY_ID[focus]) || pickPractice(pool, (s) => soundSkill(s.id), p, last.current)
    if (!target) return null
    last.current = target
    const n = optionCount(p.age, p.skills[soundSkill(target.id)]?.score ?? 0)
    const like = new Set(soundsLike(target.id))
    const seen = new Set<string>()
    const others = pair
      ? pair.filter((x) => x !== target)
      : shuffle(pool.filter((s) => !like.has(s.id) && s.grapheme !== target.grapheme)).filter((s) => (seen.has(s.grapheme) ? false : (seen.add(s.grapheme), true))).slice(0, n - 1)
    return {
      skill: soundSkill(target.id),
      answer: target.id,
      options: shuffle([target, ...others]).map((s) => ({ id: s.id, label: s.grapheme, view: <span className="grapheme grapheme-option">{s.grapheme}</span> })),
      prompt: async () => {
        await say('Find the sound')
        await wait(150)
        await playSound(target.id)
      },
      promptView: (
        <button className="sound-bubble" onClick={() => void playSound(target.id)} aria-label="Hear the sound">
          🔊
        </button>
      ),
      teach: () => say(target.keyword),
    }
  }, [p, focus])
  return <ChoiceGame game="sound-to-letter" title="Sound to Letter" emoji="🔤" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-letters" />
}

// ---------------------------------------------------------------------------
// Odd One Out: two pictures share a first sound; tap the one that doesn't.
export function OddOneOut({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const makeRound = useCallback((): ChoiceRound | null => {
    const pool = practicePool(p).filter((s) => s.position === 'start' && picturesWithSound(s.id, 'start').length >= 2)
    const target = pickPractice(pool, (s) => soundSkill(s.id), p)
    if (!target) return null
    const pair = sample(picturesWithSound(target.id, 'start'), 2)
    const odd = distractorPictures(target, 1, p)[0]
    return {
      skill: soundSkill(target.id),
      answer: odd.word,
      options: shuffle([...pair, odd]).map((x) => ({ id: x.word, label: x.word, view: <Emoji e={x.emoji} />, preview: () => void say(x.word) })),
      prompt: () => sayAll([pair[0].word, pair[1].word, odd.word, 'Which one starts with a different sound?'], 150),
      promptView: <div className="speech-bubble">Which one is different?</div>,
      teach: async () => {
        await say('These two both start with')
        await playSound(target.id)
      },
    }
  }, [p])
  return <ChoiceGame game="odd-one-out" title="Odd One Out" emoji="🤔" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

// ---------------------------------------------------------------------------
// Robot Talk: oral blending with no letters. The robot says c-a-t.
export function RobotTalk({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const last = useRef<BlendWord | undefined>(undefined)
  const makeRound = useCallback((): ChoiceRound => {
    const words = BLEND_WORDS.filter((w) => w.sounds.length === 3 && SOUND_BY_ID[w.sounds[0]].set <= (p.phonicsStage >= 2 ? 12 : 5))
    const target = pickPractice(words, () => 'tunein:oralblend', p, last.current) ?? words[0]
    last.current = target
    const n = optionCount(p.age, p.skills['tunein:oralblend']?.score ?? 0)
    const others = sample(words.filter((w) => w.word !== target.word && w.emoji !== target.emoji), n - 1)
    return {
      skill: 'tunein:oralblend',
      answer: target.word,
      options: shuffle([target, ...others]).map((w) => ({ id: w.word, label: w.word, view: <Emoji e={w.emoji} /> })),
      prompt: async () => {
        await say('Robot says')
        await playSegmented(target.sounds, 450)
      },
      promptView: <span className="robot" aria-hidden="true">🤖</span>,
      teach: async () => {
        await playSegmented(target.sounds, 120)
        await say(target.word)
      },
    }
  }, [p])
  return <ChoiceGame game="robot-talk" title="Robot Talk" emoji="🤖" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} />
}

// ---------------------------------------------------------------------------
// Sound Train: tap each carriage, push the sounds together, find the picture.
export function SoundTrain({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const words = useMemo(() => playWords(p), [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0)
  const [word, setWord] = useState<BlendWord | undefined>(() => pick(words))
  const [heard, setHeard] = useState<number[]>([])
  const [blended, setBlended] = useState(false)
  const [options, setOptions] = useState<BlendWord[]>([])
  const [misses, setMisses] = useState(0)
  const [solved, setSolved] = useState(false)

  useEffect(() => {
    if (!word) return
    setHeard([])
    setBlended(false)
    setMisses(0)
    setSolved(false)
    const n = optionCount(p.age, p.skills['read:blend']?.score ?? 0) - 1
    setOptions(shuffle([word, ...sample(words.filter((w) => w.word !== word.word && w.emoji !== word.emoji), Math.max(1, n))]))
    const t = setTimeout(() => void say('Tap each carriage to hear its sound.'), 300)
    return () => clearTimeout(t)
  }, [word]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!word) {
    return (
      <GameFrame title="Sound Train" emoji="🚂" onExit={onExit}>
        <p className="empty-note">Learn a few more sounds to unlock the Sound Train!</p>
      </GameFrame>
    )
  }

  const tapCarriage = (i: number) => {
    void playSfx('click')
    void playSound(word.sounds[i])
    if (!heard.includes(i)) setHeard((h) => [...h, i])
  }
  const push = async () => {
    setBlended(true)
    await playSfx('whistle')
    await playSegmented(word.sounds, 120)
    await say(word.word)
    await say('Which picture is it?')
  }
  const choose = async (w: BlendWord) => {
    if (solved) return
    if (misses === 0) record('read:blend', w.word === word.word, false, 'sound-train')
    if (w.word === word.word) {
      setSolved(true)
      await cheer({ helped: misses > 0, words: () => say(word.word) })
      if (index + 1 >= rounds) return onDone()
      setIndex(index + 1)
      setWord(pick(words.filter((x) => x.word !== word.word)) ?? word)
    } else {
      void playSfx('tryagain')
      setMisses((m) => m + 1)
      setOptions((o) => (misses === 0 ? o.filter((x) => x.word !== w.word) : o))
      await say("Let's push the sounds together again.")
      await playSegmented(word.sounds, 120)
      await say(word.word)
    }
  }

  return (
    <GameFrame title="Sound Train" emoji="🚂" onExit={onExit} onReplay={() => void push()} round={index} rounds={rounds}>
      <div className={`train ${blended ? 'train-go' : ''}`}>
        <span className="engine" aria-hidden="true">🚂</span>
        {word.sounds.map((id, i) => (
          <button key={i} className={`carriage ${heard.includes(i) ? 'carriage-heard' : ''}`} onClick={() => tapCarriage(i)} aria-label={`Sound ${i + 1}`}>
            {SOUND_BY_ID[id].grapheme}
          </button>
        ))}
      </div>
      <button className="big-btn push-btn" disabled={heard.length < word.sounds.length && !blended} onClick={() => void push()}>
        👉 Push them together
      </button>
      {blended && (
        <div className={`options options-${options.length}`}>
          {options.map((o) => (
            <div key={o.word} className="option-wrap">
              <button className={`option ${misses >= 2 && o.word === word.word ? 'option-hint' : ''} ${solved && o.word === word.word ? 'option-right' : ''}`} onClick={() => void choose(o)} aria-label={o.word}>
                <Emoji e={o.emoji} />
                {solved && o.word === word.word && <Burst />}
              </button>
            </div>
          ))}
        </div>
      )}
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Rhyme Pairs: memory game, find the pictures that rhyme.
interface MemCard {
  key: string
  family: number
  word: string
  emoji: string
}

export function RhymePairs({ onDone, onExit }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const pairs = p.age === 3 ? 3 : p.age === 4 ? 4 : 6
  const [cards] = useState<MemCard[]>(() => {
    const fams = sample(RHYME_FAMILIES.map((f, i) => ({ f, i })), pairs)
    return shuffle(fams.flatMap(({ f, i }) => sample(f, 2).map((c, k) => ({ key: `${i}-${k}`, family: i, word: c.word, emoji: c.emoji }))))
  })
  const [open, setOpen] = useState<string[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const busy = useRef(false)

  useEffect(() => {
    const t = setTimeout(() => void say('Find two pictures that rhyme.'), 300)
    return () => clearTimeout(t)
  }, [])

  const flip = async (c: MemCard) => {
    if (busy.current || open.includes(c.key) || matched.includes(c.key)) return
    void playSfx('pop')
    void say(c.word)
    const now = [...open, c.key]
    setOpen(now)
    if (now.length < 2) return
    busy.current = true
    const [a, b] = now.map((k) => cards.find((x) => x.key === k)!)
    await wait(700)
    const rhyme = a.family === b.family
    record('tunein:rhyme', rhyme, false, 'rhyme-pairs')
    if (rhyme) {
      void playSfx('correct')
      await sayAll([a.word, b.word, 'They rhyme!'], 40)
      const m = [...matched, a.key, b.key]
      setMatched(m)
      setOpen([])
      busy.current = false
      if (m.length === cards.length) {
        await say('You found them all!')
        onDone()
      }
    } else {
      await sayAll([a.word, b.word, 'Not a rhyme. Try again!'], 100)
      setOpen([])
      busy.current = false
    }
  }

  return (
    <GameFrame title="Rhyme Pairs" emoji="🎵" onExit={onExit} onReplay={() => void say('Find two pictures that rhyme.')}>
      <div className={`memory memory-${cards.length}`}>
        {cards.map((c) => {
          const shown = open.includes(c.key) || matched.includes(c.key)
          return (
            <button key={c.key} className={`mem-card ${shown ? 'mem-open' : ''} ${matched.includes(c.key) ? 'mem-done' : ''}`} onClick={() => void flip(c)} aria-label={shown ? c.word : 'Hidden card'}>
              {shown ? <Emoji e={c.emoji} /> : <span className="mem-back"><Pic e="🌱" /></span>}
            </button>
          )
        })}
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Sound cards: the card itself, and My Sound Deck.
const STATE_LABEL = { new: 'New', learning: 'Learning', known: 'Known', mastered: 'Mastered' } as const
const STATE_FLOWER = { new: '🌰', learning: '🌱', known: '🌷', mastered: '🌻' } as const

export function SoundCardView({ sound, onNext, auto = true }: { sound: SoundCard; onNext?: () => void; auto?: boolean }) {
  const p = useChild()
  const state = cardState(p.skills[soundSkill(sound.id)])
  const examples = picturesWithSound(sound.id).slice(0, 3)

  const present = useCallback(async () => {
    await playSound(sound.id)
    await wait(200)
    await say(`as in ${sound.keyword}`)
    await wait(200)
    await playSound(sound.id)
    await say(spokenAction(sound.action))
    await playSound(sound.id)
    await playSound(sound.id)
  }, [sound])

  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => void present(), 300)
    return () => clearTimeout(t)
  }, [present, auto])

  return (
    <div className="sound-card-big">
      <div className="sc-front">
        <button className="sc-grapheme" onClick={() => void playSound(sound.id)} aria-label={`Hear ${sound.grapheme}`}>
          {sound.grapheme}
        </button>
        <button className="sc-picture" onClick={() => void present()} aria-label={sound.keyword}>
          <Pic e={sound.emoji} label={sound.keyword} />
        </button>
      </div>
      <p className="sc-action">{sound.action}</p>
      <div className="sc-examples">
        {examples.map((x) => (
          <button key={x.word} className="sc-example" onClick={() => void say(x.word)} aria-label={x.word}>
            <Pic e={x.emoji} label={x.word} />
          </button>
        ))}
      </div>
      <div className="sc-state">
        <Pic e={STATE_FLOWER[state]} /> {STATE_LABEL[state]}
      </div>
      {onNext && (
        <button className="big-btn" onClick={onNext}>
          ✅ Got it!
        </button>
      )}
    </div>
  )
}

export function SoundDeck({ onExit }: GameProps) {
  const p = useChild()
  // Before letters start, show the first sounds so the deck can still be explored.
  const own = p.phonicsStage === 0 ? [] : unlockedSounds(p)
  const cards = own.length ? own : playSounds(p)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    void say(own.length ? 'Here are your sound cards. Tap one!' : 'Here are the first sounds. Tap one!')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const open = openId ? SOUND_BY_ID[openId] : null
  return (
    <GameFrame title="My Sound Deck" emoji="🃏" onExit={openId ? () => setOpenId(null) : onExit}>
      {open ? (
        <SoundCardView sound={open} onNext={() => setOpenId(null)} />
      ) : cards.length === 0 ? (
        <p className="empty-note"><Pic e="🌱" /> Your sound cards will grow here.</p>
      ) : (
        <div className="deck">
          {cards.map((s) => {
            const st = cardState(p.skills[soundSkill(s.id)])
            return (
              <button key={s.id} className={`deck-card deck-${st}`} onClick={() => setOpenId(s.id)} aria-label={`${s.grapheme}, ${STATE_LABEL[st]}`}>
                <span className="deck-grapheme">{s.grapheme}</span>
                <span className="deck-flower"><Pic e={STATE_FLOWER[st]} /></span>
              </button>
            )
          })}
        </div>
      )}
    </GameFrame>
  )
}
