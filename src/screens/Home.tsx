import { useEffect, useState } from 'react'
import { Monster } from '../components/Monster'
import { Pic } from '../components/Pic'
import { GrownUpGate } from '../components/GrownUpGate'
import { Burst } from '../components/Burst'
import { useChild } from '../lib/store'
import { GAMES, WORLDS, lockReason, type GameDef, type WorldId } from '../games/registry'
import { cardState } from '../lib/learner'
import { soundSkill, unlockedSounds } from '../lib/curriculum'
import { playSfx, say, sayAll } from '../lib/speech'

interface HomeProps {
  onWorld: (w: WorldId) => void
  onSession: () => void
  onParent: () => void
  onSwitch: () => void
}

export function Home({ onWorld, onSession, onParent, onSwitch }: HomeProps) {
  const p = useChild()
  const [gate, setGate] = useState(false)
  const sounds = unlockedSounds(p)
  const flowers = sounds.map((s) => cardState(p.skills[soundSkill(s.id)])).filter((st) => st === 'known' || st === 'mastered')

  useEffect(() => {
    const t = setTimeout(() => void sayAll(['Hello', p.name, "Tap the big green button to start today's path."]), 400)
    return () => clearTimeout(t)
  }, [p.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="screen home">
      <header className="home-bar">
        <button className="icon-btn" onClick={onSwitch} aria-label="Switch player">
          👥
        </button>
        <div className="home-me">
          <Monster look={p.monster} size={64} />
          <span className="home-name">{p.name}</span>
          <span className="stickers" aria-label={`${p.stickers} stickers`}>
            ⭐ {p.stickers}
          </span>
        </div>
        <button className="icon-btn" onClick={() => setGate(true)} aria-label="Grown-ups">
          🔒
        </button>
      </header>

      <button
        className="path-btn"
        onClick={() => {
          void playSfx('whoosh')
          onSession()
        }}
      >
        ▶ Today's Path
      </button>

      <div className="worlds">
        {WORLDS.map((w) => (
          <button
            key={w.id}
            className={`world ${w.live ? '' : 'world-soon'}`}
            style={{ background: w.colour }}
            onClick={() => {
              void playSfx('pop')
              if (w.live) onWorld(w.id)
              else void say(`${w.title} is coming soon!`)
            }}
            aria-label={w.live ? w.title : `${w.title}, coming soon`}
          >
            <span className="world-emoji"><Pic e={w.emoji} /></span>
            <span className="world-title">{w.title}</span>
            {!w.live && <span className="soon">Soon</span>}
          </button>
        ))}
      </div>

      <div className="garden" aria-label={`My garden: ${flowers.length} sound flowers`}>
        <span className="garden-label">My garden</span>
        {flowers.length === 0 ? <span className="garden-empty"><Pic e="🌱" /> Learn sounds to grow flowers</span> : flowers.map((st, i) => <Pic key={i} e={st === 'mastered' ? '🌻' : '🌷'} />)}
      </div>

      {gate && (
        <GrownUpGate
          onPass={() => {
            setGate(false)
            onParent()
          }}
          onCancel={() => setGate(false)}
        />
      )}
    </div>
  )
}

export function WorldScreen({ world, onGame, onBack }: { world: WorldId; onGame: (id: string) => void; onBack: () => void }) {
  const p = useChild()
  const w = WORLDS.find((x) => x.id === world)!
  const games = GAMES.filter((g) => g.world === world)
  const groups = [...new Set(games.map((g) => g.group ?? ''))]
  const anyLocked = games.some((g) => !g.available(p))
  useEffect(() => {
    void say(`${w.title}. Pick a game!`)
  }, [w.title])
  const tile = (g: GameDef) => {
    const open = g.available(p)
    const lock = open ? null : lockReason(g, p)
    return (
      <button
        key={g.id}
        className={`tile ${open ? '' : 'tile-locked'}`}
        onClick={() => {
          if (lock) {
            void playSfx('blip')
            void say(lock.say)
            return
          }
          void playSfx('pop')
          onGame(g.id)
        }}
        aria-label={open ? g.title : `${g.title}, locked`}
      >
        <span className="tile-emoji"><Pic e={g.emoji} /></span>
        <span className="tile-title">{g.title}</span>
        {lock && <span className="tile-lock">🔒 {lock.note}</span>}
      </button>
    )
  }
  return (
    <div className="screen world-screen" style={{ ['--world' as string]: w.colour }}>
      <header className="home-bar">
        <button className="icon-btn" onClick={onBack} aria-label="Back home">
          🏠
        </button>
        <h1 className="screen-title">
          <Pic e={w.emoji} /> {w.title}
        </h1>
        <div className="icon-btn-spacer" />
      </header>
      {groups.map((name) => (
        <section key={name} className="tile-group">
          {name && <h2 className="tile-group-title">{name}</h2>}
          <div className="tiles">{games.filter((g) => (g.group ?? '') === name).map(tile)}</div>
        </section>
      ))}
      {anyLocked && <p className="small locked-note">Games with a 🔒 open as your child learns more sounds or gets older. Grown-ups can change the phonics stage in Settings.</p>}
    </div>
  )
}

export function WellDone({ onAgain, onHome }: { onAgain: () => void; onHome: () => void }) {
  const p = useChild()
  useEffect(() => {
    void playSfx('fanfare')
    void sayAll(['Well done', p.name, 'Play again, or go home?'])
  }, [p.name])
  return (
    <div className="screen well-done">
      <div className="celebrate">
        <Monster look={p.monster} size={180} mood="cheer" />
        <Burst />
      </div>
      <h1 className="screen-title">Well done, {p.name}!</h1>
      <div className="row-btns">
        <button className="big-btn" onClick={onAgain}>
          🔁 Again
        </button>
        <button className="big-btn alt" onClick={onHome}>
          🏠 Home
        </button>
      </div>
    </div>
  )
}

export function BreakTime({ onParent }: { onParent: () => void }) {
  const p = useChild()
  const [gate, setGate] = useState(false)
  useEffect(() => {
    void sayAll(["That's all the playing for today.", 'Time for a break!', "Let's play again tomorrow."])
  }, [p.name])
  return (
    <div className="screen well-done">
      <Monster look={p.monster} size={180} mood="sleepy" />
      <h1 className="screen-title">Time for a break!</h1>
      <p className="lead">See you tomorrow. 🌙</p>
      <button className="link-btn" onClick={() => setGate(true)}>
        Grown-ups
      </button>
      {gate && <GrownUpGate onPass={onParent} onCancel={() => setGate(false)} />}
    </div>
  )
}
