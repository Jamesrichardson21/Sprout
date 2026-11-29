import { Pic } from '../components/Pic'
import { useState } from 'react'
import { Monster } from '../components/Monster'
import { GrownUpGate } from '../components/GrownUpGate'
import { useStore } from '../lib/store'
import { MAX_PROFILES, MONSTER_COLOURS, demoProfile, newProfile, type Age, type MonsterLook } from '../lib/profile'
import { say, sayAll } from '../lib/speech'

export function ProfilePicker({ onPicked, onCreate }: { onPicked: () => void; onCreate: () => void }) {
  const { data, selectProfile, addProfile } = useStore()
  const [gate, setGate] = useState(false)
  const tryDemo = () => {
    const p = demoProfile()
    addProfile(p)
    selectProfile(p.id)
    void say('Hello! Welcome to Sprout.')
    onPicked()
  }

  if (data.profiles.length === 0) {
    return (
      <div className="screen welcome">
        <h1 className="logo"><Pic e="🌱" /> Sprout</h1>
        <p className="lead">Phonics, numbers and mark making for ages 3 to 5.</p>
        <p className="small">For grown-ups: set up a profile for your child to begin. Everything stays on this device.</p>
        <div className="row-btns">
          <button className="big-btn" onClick={onCreate}>
            ➕ Set up a child
          </button>
          <button className="big-btn alt" onClick={tryDemo}>
            👀 Try the demo
          </button>
        </div>
        <p className="small">The demo is a 5-year-old who already knows a few sounds. Turn your sound on: everything is spoken.</p>
      </div>
    )
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Who's playing?</h1>
      <div className="profile-grid">
        {data.profiles.map((p) => (
          <button
            key={p.id}
            className="profile-card"
            onClick={() => {
              selectProfile(p.id)
              void sayAll(['Hello', p.name])
              onPicked()
            }}
          >
            <Monster look={p.monster} size={120} />
            <span className="profile-name">{p.name}</span>
          </button>
        ))}
        {data.profiles.length < MAX_PROFILES && (
          <button className="profile-card profile-add" onClick={() => setGate(true)} aria-label="Add a child (grown-ups)">
            <span className="plus">➕</span>
            <span className="profile-name small">Add child</span>
          </button>
        )}
      </div>
      {gate && (
        <GrownUpGate
          onPass={() => {
            setGate(false)
            onCreate()
          }}
          onCancel={() => setGate(false)}
        />
      )}
    </div>
  )
}

export function CreateProfile({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { addProfile, selectProfile, data } = useStore()
  const [name, setName] = useState('')
  const [age, setAge] = useState<Age>(4)
  const [look, setLook] = useState<MonsterLook>({ colour: MONSTER_COLOURS[0], eyes: 2, horns: true, mouth: 'smile' })

  const create = () => {
    const p = newProfile(name, age, look)
    addProfile(p)
    selectProfile(p.id)
    void sayAll(['Hello', p.name, 'Meet your monster.'])
    onDone()
  }

  return (
    <div className="screen create">
      <h1 className="screen-title">New player</h1>
      <div className="create-grid">
        <div className="create-form">
          <label className="field">
            <span>First name or nickname</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="e.g. Mia" autoComplete="off" />
          </label>
          <div className="field">
            <span>Age</span>
            <div className="seg">
              {([3, 4, 5] as Age[]).map((a) => (
                <button key={a} className={`seg-btn ${age === a ? 'seg-on' : ''}`} onClick={() => setAge(a)}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <p className="small">
            Age 3 starts with listening games (no letters yet). Ages 4–5 start with the first letter sounds. You can change this later in the grown-ups area.
          </p>
          <p className="small">🔒 We only store a first name, age and monster, on this device. No accounts, no ads, nothing shared.</p>
        </div>
        <div className="monster-builder">
          <Monster look={look} size={180} mood="cheer" />
          <div className="swatches">
            {MONSTER_COLOURS.map((c) => (
              <button key={c} className={`swatch ${look.colour === c ? 'swatch-on' : ''}`} style={{ background: c }} onClick={() => setLook({ ...look, colour: c })} aria-label={`Colour ${c}`} />
            ))}
          </div>
          <div className="seg">
            {([1, 2, 3] as const).map((e) => (
              <button key={e} className={`seg-btn ${look.eyes === e ? 'seg-on' : ''}`} onClick={() => setLook({ ...look, eyes: e })} aria-label={`${e} eyes`}>
                {'👁️'.repeat(e)}
              </button>
            ))}
          </div>
          <div className="seg">
            <button className={`seg-btn ${look.horns ? 'seg-on' : ''}`} onClick={() => setLook({ ...look, horns: !look.horns })}>
              🦄 Horns
            </button>
            {(['smile', 'grin', 'oh'] as const).map((m) => (
              <button key={m} className={`seg-btn ${look.mouth === m ? 'seg-on' : ''}`} onClick={() => setLook({ ...look, mouth: m })} aria-label={`Mouth ${m}`}>
                {m === 'smile' ? '🙂' : m === 'grin' ? '😁' : '😮'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="row-btns">
        {data.profiles.length > 0 && (
          <button className="link-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="big-btn" onClick={create}>
          ✅ Let's play
        </button>
      </div>
    </div>
  )
}
