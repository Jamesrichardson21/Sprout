// Sound Garden, part 2: segmenting and spelling (Sound Buttons, Word Builder),
// tricky words, where a sound sits in a word, alien words, Stretch and Say,
// and picture sound cards.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChoiceGame, type ChoiceRound } from '../components/ChoiceGame'
import { cheer } from '../lib/cheer'
import { GameFrame } from '../components/GameFrame'
import { BlendSlider } from '../components/BlendSlider'
import { Burst } from '../components/Burst'
import { Pic } from '../components/Pic'
import { useChild, useStore } from '../lib/store'
import { SOUNDS, SOUND_BY_ID, TRICKY_WORDS, type SoundPosition } from '../data/sounds'
import { AMBIGUOUS, CLEAR_PICTURES, PICTURES, type Picture } from '../data/pictures'
import { ALIEN_WORDS, BLEND_WORDS, TRICKY_PARTS, graphemesOf, type BlendWord } from '../data/words'
import { soundsLike, unlockedSounds, unlockedWords } from '../lib/curriculum'
import { optionCount } from '../lib/learner'
import { pick, sample, shuffle } from '../lib/random'
import { playKey, playSegmented, playSfx, playSound, say, sayAll, wait } from '../lib/speech'
import type { GameProps } from './types'

const Big = ({ e }: { e: string }) => (
  <span className="pic pic-big">
    <Pic e={e} />
  </span>
)

// ---------------------------------------------------------------------------
// Sound Buttons (hear a word, tap its sounds in order) and Word Builder
// (see a picture, build its word from letter tiles).
interface Tile {
  key: number
  soundId: string
  grapheme: string
}

function BuildWord({ mode, onDone, onExit, rounds = 4 }: GameProps & { mode: 'sounds' | 'picture' }) {
  const p = useChild()
  const { record } = useStore()
  const words = useMemo(() => unlockedWords(p).filter((w) => w.sounds.length <= (p.age >= 5 ? 4 : 3)), [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0)
  const [word, setWord] = useState<BlendWord | undefined>(() => pick(words))
  const [tiles, setTiles] = useState<Tile[]>([])
  const [filled, setFilled] = useState(0)
  const [misses, setMisses] = useState(0)
  const [slotMisses, setSlotMisses] = useState(0)
  const [done, setDone] = useState(false)
  const skill = mode === 'sounds' ? 'write:segment' : 'write:spell'
  const title = mode === 'sounds' ? 'Sound Buttons' : 'Word Builder'

  const prompt = useCallback(async () => {
    if (!word) return
    if (mode === 'sounds') await sayAll(['Listen.', word.word, 'Tap the sounds you can hear, in order.'])
    else await sayAll(['Build the word', word.word])
  }, [word, mode])

  useEffect(() => {
    if (!word) return
    const own = graphemesOf(word)
    const extra = p.age >= 5 ? 3 : 2
    const like = new Set(word.sounds.flatMap(soundsLike))
    const distractors = sample(
      unlockedSounds(p).filter((s) => !like.has(s.id) && !own.includes(s.grapheme)),
      extra,
    )
    setTiles(
      shuffle([
        ...word.sounds.map((id, i) => ({ key: i, soundId: id, grapheme: SOUND_BY_ID[id].grapheme })),
        ...distractors.map((s, i) => ({ key: 100 + i, soundId: s.id, grapheme: s.grapheme })),
      ]),
    )
    setFilled(0)
    setMisses(0)
    setSlotMisses(0)
    setDone(false)
    const t = setTimeout(() => void prompt(), 300)
    return () => clearTimeout(t)
  }, [word]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!word) {
    return (
      <GameFrame title={title} emoji="🔘" onExit={onExit}>
        <p className="empty-note">Learn a few more sounds to unlock this game!</p>
      </GameFrame>
    )
  }

  const expected = word.sounds[filled]
  const tap = async (t: Tile) => {
    if (done) return
    // Same written piece counts (e.g. either "d" tile in "dad").
    if (t.grapheme === SOUND_BY_ID[expected].grapheme) {
      void playSound(t.soundId)
      setTiles((ts) => ts.filter((x) => x.key !== t.key))
      const n = filled + 1
      setFilled(n)
      setSlotMisses(0)
      if (n === word.sounds.length) {
        setDone(true)
        record(skill, misses === 0, false, mode === 'sounds' ? 'sound-buttons' : 'word-builder')
        await cheer({
          helped: misses > 0,
          words: async () => {
            await playSegmented(word.sounds, 90)
            await say(word.word)
          },
        })
        if (index + 1 >= rounds) return onDone()
        setIndex(index + 1)
        setWord(pick(words.filter((w) => w.word !== word.word)) ?? word)
      }
      return
    }
    void playSfx('tryagain')
    setMisses((m) => m + 1)
    setSlotMisses((m) => m + 1)
    if (slotMisses === 0) {
      await wait(300)
      await say(word.word)
      await playSegmented(word.sounds, 300)
    }
  }

  return (
    <GameFrame title={title} emoji={mode === 'sounds' ? '🔘' : '🧲'} onExit={onExit} onReplay={() => void prompt()} round={index} rounds={rounds}>
      <div className="prompt">
        {mode === 'picture' || done ? (
          <button className="pic-btn" onClick={() => void say(word.word)} aria-label={word.word}>
            <Big e={word.emoji} />
          </button>
        ) : (
          <button className="sound-bubble" onClick={() => void prompt()} aria-label="Hear the word">
            🔊
          </button>
        )}
      </div>
      <div className="frame" aria-label="Sound boxes">
        {word.sounds.map((id, i) => (
          <span key={i} className={`frame-box ${i < filled ? 'frame-full' : i === filled ? 'frame-next' : ''}`}>
            {i < filled ? SOUND_BY_ID[id].grapheme : ''}
            {done && <Burst />}
          </span>
        ))}
      </div>
      <div className={`tiles-tray ${mode === 'picture' ? 'tray-magnets' : ''}`}>
        {tiles.map((t) => (
          <button
            key={t.key}
            className={`tile-letter ${slotMisses >= 2 && t.grapheme === SOUND_BY_ID[expected]?.grapheme ? 'option-hint' : ''}`}
            onClick={() => void tap(t)}
            aria-label={t.grapheme}
          >
            {t.grapheme}
          </button>
        ))}
      </div>
    </GameFrame>
  )
}

export const SoundButtons = (props: GameProps) => <BuildWord mode="sounds" {...props} />
export const WordBuilder = (props: GameProps) => <BuildWord mode="picture" {...props} />

// ---------------------------------------------------------------------------
// Tricky Word Tower: find the tricky word, add it to the tower.
export function TrickyWord({ word }: { word: string }) {
  const part = TRICKY_PARTS[word] ?? ''
  const at = part ? word.lastIndexOf(part) : -1
  if (at < 0) return <span className="tricky">{word}</span>
  return (
    <span className="tricky">
      {word.slice(0, at)}
      <span className="tricky-part">{part}</span>
      {word.slice(at + part.length)}
    </span>
  )
}

export function trickyWordsFor(stage: number): string[] {
  return stage >= 2 ? [...TRICKY_WORDS[1], ...TRICKY_WORDS[2]] : TRICKY_WORDS[1]
}

export function TrickyTower({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const built = useRef<string[]>([])
  const last = useRef('')
  const makeRound = useCallback(
    (i: number): ChoiceRound => {
      if (i === 0) built.current = []
      const pool = trickyWordsFor(p.phonicsStage)
      const target = pick(pool.filter((w) => w !== last.current))
      last.current = target
      const n = Math.min(optionCount(p.age, p.skills[`tricky:${target}`]?.score ?? 0), pool.length)
      const opts = shuffle([target, ...sample(pool.filter((w) => w !== target), n - 1)])
      const tower = [...built.current]
      return {
        skill: `tricky:${target}`,
        answer: target,
        options: opts.map((w) => ({ id: w, label: w, view: <span className="brick-word"><TrickyWord word={w} /></span> })),
        prompt: () => say(`Find the word ${target}.`),
        promptView: (
          <div className="tower-wrap">
            <div className="word-tower" aria-label={`Tower: ${tower.join(', ')}`}>
              {tower.map((w, k) => (
                <span key={k} className="brick" style={{ ['--i' as string]: k }}>
                  {w}
                </span>
              ))}
            </div>
            <button className="sound-bubble" onClick={() => void say(`Find the word ${target}.`)} aria-label="Hear the word">
              🔊
            </button>
          </div>
        ),
        afterCorrect: () => {
          built.current = [...built.current, target]
        },
        teach: () => say(target),
      }
    },
    [p],
  )
  return <ChoiceGame game="tricky-tower" title="Tricky Word Tower" emoji="🧱" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-bricks" />
}

// ---------------------------------------------------------------------------
// Where's the Sound? Start, middle or end of the word.
interface Spot {
  pic: Picture
  sound: string
  pos: SoundPosition
}

const POS_LINE: Record<SoundPosition, string> = { start: 'At the start!', middle: 'In the middle!', end: 'At the end!' }

export function WhereSound({ onDone, onExit, rounds = 5 }: GameProps) {
  const p = useChild()
  const spots = useMemo(() => {
    const ids = new Set(unlockedSounds(p).map((s) => s.id))
    const out: Spot[] = []
    for (const pic of PICTURES)
      for (const [sound, pos] of Object.entries(pic.sounds))
        if (ids.has(sound) && !(pos === 'start' && AMBIGUOUS.has(pic.word))) out.push({ pic, sound, pos })
    return out
  }, [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const lastPos = useRef<SoundPosition | null>(null)

  const makeRound = useCallback((): ChoiceRound | null => {
    if (!spots.length) return null
    // Keep the three answers balanced so "start" isn't always right.
    const want = pick((['start', 'middle', 'end'] as SoundPosition[]).filter((x) => x !== lastPos.current && spots.some((s) => s.pos === x)))
    const spot = pick(spots.filter((s) => s.pos === want))
    lastPos.current = spot.pos
    const prompt = async () => {
      await say(spot.pic.word)
      await wait(150)
      await say('Where can you hear this sound?')
      await playSound(spot.sound)
    }
    return {
      skill: 'listen:position',
      answer: spot.pos,
      options: (['start', 'middle', 'end'] as SoundPosition[]).map((pos, k) => ({
        id: pos,
        label: pos,
        view: (
          <span className="where-car">
            <span className="where-cars">
              {[0, 1, 2].map((c) => (
                <span key={c} className={`where-box ${c === k ? 'where-on' : ''}`} />
              ))}
            </span>
            <span className="where-label">{pos}</span>
          </span>
        ),
      })),
      prompt,
      promptView: (
        <div className="where-prompt">
          <button className="pic-btn" onClick={() => void say(spot.pic.word)} aria-label={spot.pic.word}>
            <Big e={spot.pic.emoji} />
          </button>
          <button className="sound-bubble" onClick={() => void playSound(spot.sound)} aria-label="Hear the sound">
            🔊 <span className="grapheme">{SOUND_BY_ID[spot.sound].grapheme}</span>
          </button>
        </div>
      ),
      teach: () => say(POS_LINE[spot.pos]),
    }
  }, [spots])
  return <ChoiceGame game="where-sound" title="Where's the Sound?" emoji="🚃" rounds={rounds} makeRound={makeRound} onDone={onDone} onExit={onExit} optionClass="options-where" />
}

// ---------------------------------------------------------------------------
// Silly or Real? Read the word, then decide: real word or alien word.
export function SillyOrReal({ onDone, onExit, rounds = 6 }: GameProps) {
  const p = useChild()
  const { record } = useStore()
  const pool = useMemo(() => {
    const ids = new Set(unlockedSounds(p).map((s) => s.id))
    const ok = (w: BlendWord) => w.sounds.every((s) => ids.has(s))
    return { real: unlockedWords(p), alien: ALIEN_WORDS.filter(ok) }
  }, [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const choose = useCallback(() => {
    const alien = pool.alien.length > 0 && (pool.real.length === 0 || Math.random() < 0.5)
    return { w: pick(alien ? pool.alien : pool.real), alien }
  }, [pool])
  const [index, setIndex] = useState(0)
  const [cur, setCur] = useState(choose)
  const [answer, setAnswer] = useState<'real' | 'alien' | null>(null)
  const [missed, setMissed] = useState(false)

  const intro = useCallback(() => say('Read the word. Is it a real word, or an alien word?'), [])
  useEffect(() => {
    const t = setTimeout(() => void intro(), 300)
    return () => clearTimeout(t)
  }, [cur, intro])

  if (!cur.w) {
    return (
      <GameFrame title="Silly or Real?" emoji="👽" onExit={onExit}>
        <p className="empty-note">Learn a few more sounds to unlock this game!</p>
      </GameFrame>
    )
  }

  const decide = async (pickAlien: boolean) => {
    if (answer) return
    const right = pickAlien === cur.alien
    if (!missed) record('read:silly', right, false, 'silly-or-real')
    if (!right) {
      setMissed(true)
      void playSfx('tryagain')
      await say("Let's push the sounds together and listen.")
      await playSegmented(cur.w.sounds, 150)
      if (cur.alien) await playKey(`alien ${cur.w.word}`)
      else await say(cur.w.word)
      return
    }
    setAnswer(cur.alien ? 'alien' : 'real')
    await cheer({
      helped: missed,
      words: () => (cur.alien ? say("Yes! That's an alien word.") : say(cur.w.word)),
    })
    if (index + 1 >= rounds) return onDone()
    setIndex(index + 1)
    setAnswer(null)
    setMissed(false)
    setCur(choose())
  }

  return (
    <GameFrame title="Silly or Real?" emoji="👽" onExit={onExit} onReplay={() => void intro()} round={index} rounds={rounds}>
      <BlendSlider key={`${index}-${cur.w.word}`} sounds={cur.w.sounds} word={cur.w.word} alien={cur.alien} />
      <div className="options options-2">
        <div className="option-wrap">
          <button className={`option ${answer === 'real' ? 'option-right' : ''}`} onClick={() => void decide(false)} aria-label="Real word">
            <span className="pic">{answer === 'real' ? <Pic e={cur.w.emoji} /> : <Pic e="🌍" />}</span>
            <span className="option-caption">real</span>
            {answer === 'real' && <Burst />}
          </button>
        </div>
        <div className="option-wrap">
          <button className={`option ${answer === 'alien' ? 'option-right' : ''}`} onClick={() => void decide(true)} aria-label="Alien word">
            <span className="pic">
              <Pic e="👽" />
            </span>
            <span className="option-caption">alien</span>
            {answer === 'alien' && <Burst />}
          </button>
        </div>
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Stretch and Say: practise blending with the finger slider.
export function StretchSay({ onExit }: GameProps) {
  const p = useChild()
  // Before enough sounds are unlocked, use the first easy words (sat, pin, map, dog, cat ...).
  const words = useMemo(() => {
    const mine = unlockedWords(p)
    return shuffle(mine.length >= 4 ? mine : BLEND_WORDS.filter((w) => w.sounds.every((s) => SOUND_BY_ID[s].set <= 3)))
  }, [p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [heard, setHeard] = useState(false)
  useEffect(() => {
    void say('Slide your finger under the word. Slowly, then faster!')
  }, [])
  const w = words[i % Math.max(1, words.length)]
  if (!w) {
    return (
      <GameFrame title="Stretch and Say" emoji="🐢" onExit={onExit}>
        <p className="empty-note">Learn a few more sounds to unlock this game!</p>
      </GameFrame>
    )
  }
  return (
    <GameFrame title="Stretch and Say" emoji="🐢" onExit={onExit} onReplay={() => void say('Slide your finger under the word. Slowly, then faster!')}>
      <div className={`reveal ${heard ? 'reveal-on' : ''}`} aria-hidden={!heard}>
        <Big e={heard ? w.emoji : '❓'} />
      </div>
      <BlendSlider key={w.word} sounds={w.sounds} word={w.word} onWord={() => setHeard(true)} />
      <div className="row-btns">
        <button className="big-btn alt" onClick={() => (setHeard(false), setI(i + 1))} aria-label="Next word">
          Next ➡️
        </button>
      </div>
    </GameFrame>
  )
}

// ---------------------------------------------------------------------------
// Picture sound cards: a picture with the letters that make its first sound
// (ch for chair), or the whole word with that sound picked out.
export interface PictureCard {
  word: string
  emoji: string
  sound: string
  /** sound ids for the whole word, when the word is decodable */
  sounds?: string[]
}

export function pictureCards(): PictureCard[] {
  const blend = new Map(BLEND_WORDS.map((w) => [w.word, w]))
  const seen = new Set<string>()
  const out: PictureCard[] = []
  for (const pic of CLEAR_PICTURES) {
    const start = Object.entries(pic.sounds).find(([, pos]) => pos === 'start')?.[0]
    const s = start && SOUND_BY_ID[start]
    if (!s || !pic.word.toLowerCase().startsWith(s.grapheme) || seen.has(pic.word)) continue
    seen.add(pic.word)
    out.push({ word: pic.word, emoji: pic.emoji, sound: s.id, sounds: blend.get(pic.word)?.sounds })
  }
  for (const w of BLEND_WORDS) {
    if (seen.has(w.word) || !SOUND_BY_ID[w.sounds[0]]) continue
    seen.add(w.word)
    out.push({ word: w.word, emoji: w.emoji, sound: w.sounds[0], sounds: w.sounds })
  }
  const order = new Map(SOUNDS.map((s, i) => [s.id, i]))
  return out.sort((a, b) => (order.get(a.sound) ?? 0) - (order.get(b.sound) ?? 0))
}

export function PictureCards({ onExit }: GameProps) {
  const p = useChild()
  const all = useMemo(pictureCards, [])
  const mine = useMemo(() => {
    const ids = new Set(unlockedSounds(p).map((s) => s.id))
    return all.filter((c) => ids.has(c.sound))
  }, [all, p.phonicsStage]) // eslint-disable-line react-hooks/exhaustive-deps
  const [style, setStyle] = useState<'start' | 'word'>('start')
  const [scope, setScope] = useState<'mine' | 'all'>(mine.length ? 'mine' : 'all')
  const [sound, setSound] = useState<string>('any')
  const [i, setI] = useState(0)
  const startX = useRef<number | null>(null)

  const deck = (scope === 'mine' ? mine : all).filter((c) => sound === 'any' || c.sound === sound)
  const soundsInDeck = [...new Set((scope === 'mine' ? mine : all).map((c) => c.sound))]
  const card = deck[((i % deck.length) + deck.length) % deck.length]

  useEffect(() => {
    if (card) void say(card.word)
  }, [card?.word]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (d: number) => {
    void playSfx('whoosh')
    setI((k) => k + d)
  }
  const g = card ? SOUND_BY_ID[card.sound].grapheme : ''

  return (
    <GameFrame title="Picture Cards" emoji="🖼️" onExit={onExit}>
      <div className="card-controls">
        <div className="seg">
          <button className={`seg-btn ${style === 'start' ? 'seg-on' : ''}`} onClick={() => setStyle('start')}>
            <span className="grapheme">ch</span> <Pic e="🪑" />
          </button>
          <button className={`seg-btn ${style === 'word' ? 'seg-on' : ''}`} onClick={() => setStyle('word')}>
            <span className="grapheme">chair</span>
          </button>
        </div>
        <div className="seg">
          <button className={`seg-btn small-seg ${scope === 'mine' ? 'seg-on' : ''}`} onClick={() => (setScope('mine'), setSound('any'), setI(0))} disabled={!mine.length}>
            My sounds
          </button>
          <button className={`seg-btn small-seg ${scope === 'all' ? 'seg-on' : ''}`} onClick={() => (setScope('all'), setSound('any'), setI(0))}>
            All sounds
          </button>
        </div>
      </div>
      <div className="sound-chips" role="toolbar" aria-label="Choose a sound">
        <button className={`chip-sound ${sound === 'any' ? 'chip-on' : ''}`} onClick={() => (setSound('any'), setI(0))}>
          all
        </button>
        {soundsInDeck.map((id) => (
          <button key={id} className={`chip-sound ${sound === id ? 'chip-on' : ''}`} onClick={() => (setSound(id), setI(0), void playSound(id))}>
            {SOUND_BY_ID[id].grapheme}
          </button>
        ))}
      </div>
      {card && (
        <div className="pcard-row">
          <button className="icon-btn" onClick={() => go(-1)} aria-label="Previous card">
            ◀
          </button>
          <div
            className={`pcard ${style === 'word' && card.sounds ? 'pcard-blend' : ''}`}
            onPointerDown={(e) => (startX.current = e.clientX)}
            onPointerUp={(e) => {
              if (startX.current !== null && Math.abs(e.clientX - startX.current) > 60) go(e.clientX < startX.current ? 1 : -1)
              startX.current = null
            }}
          >
            <button className="pcard-pic" onClick={() => void say(card.word)} aria-label={card.word}>
              <Pic e={card.emoji} />
            </button>
            {style === 'start' ? (
              <button className="pcard-g" onClick={() => void playSound(card.sound)} aria-label={`Sound ${g}`}>
                {g}
              </button>
            ) : card.sounds ? (
              <BlendSlider key={card.word} sounds={card.sounds} word={card.word} />
            ) : (
              <button className="pcard-word" onClick={() => void say(card.word)} aria-label={card.word}>
                <span className="pcard-start" onClick={(e) => (e.stopPropagation(), void playSound(card.sound))}>
                  {card.word.slice(0, g.length)}
                </span>
                {card.word.slice(g.length)}
              </button>
            )}
          </div>
          <button className="icon-btn" onClick={() => go(1)} aria-label="Next card">
            ▶
          </button>
        </div>
      )}
      <p className="small">{deck.length ? `${(((i % deck.length) + deck.length) % deck.length) + 1} of ${deck.length}` : ''}</p>
    </GameFrame>
  )
}
