import { useMemo, useState } from 'react'
import { VoiceStudio } from './Studio'
import { Monster } from '../components/Monster'
import { useStore } from '../lib/store'
import { SOUNDS, MAX_SET, soundsInSet } from '../data/sounds'
import { ALL_SHAPES } from '../data/tracing'
import { cardState, localDate, type CardState } from '../lib/learner'
import { currentSet, soundSkill } from '../lib/curriculum'
import { loadGallery, type Profile, type Settings } from '../lib/profile'
import { HOW_TO_HELP, TALK_TOGETHER } from '../data/missions'
import { analyse } from '../lib/insights'
import { FocusAreas } from './Focus'

const STATE_COLOUR: Record<CardState, string> = { new: '#e9e4d8', learning: '#ffd98a', known: '#a8dd9b', mastered: '#3f8f5b' }
const STATE_TEXT: Record<CardState, string> = { new: 'Not started', learning: 'Learning', known: 'Known', mastered: 'Mastered' }

const OTHER_SKILLS: { id: string; label: string; world: string }[] = [
  { id: 'tunein:safari', label: 'Listening to everyday sounds', world: 'Sound Garden' },
  { id: 'tunein:rhyme', label: 'Hearing rhymes', world: 'Sound Garden' },
  { id: 'tunein:oralblend', label: 'Oral blending (robot talk)', world: 'Sound Garden' },
  { id: 'read:blend', label: 'Blending to read words', world: 'Sound Garden' },
  { id: 'read:aloud', label: 'Reading words aloud', world: 'Sound Garden' },
  { id: 'read:silly', label: 'Reading made-up words', world: 'Sound Garden' },
  { id: 'listen:position', label: 'Where a sound is in a word', world: 'Sound Garden' },
  { id: 'write:segment', label: 'Hearing each sound', world: 'Sound Garden' },
  { id: 'write:spell', label: 'Spelling with letters', world: 'Sound Garden' },
  { id: 'math:count', label: 'Counting objects', world: 'Number Town' },
  { id: 'math:subitise', label: 'Seeing amounts without counting', world: 'Number Town' },
  { id: 'math:compare', label: 'More and fewer', world: 'Number Town' },
  { id: 'math:numeral', label: 'Matching numerals to amounts', world: 'Number Town' },
  { id: 'math:bonds', label: 'Number bonds', world: 'Number Town' },
  { id: 'math:pattern', label: 'Patterns', world: 'Number Town' },
  { id: 'math:shape', label: 'Shapes', world: 'Number Town' },
  { id: 'math:measure', label: 'Size and weight', world: 'Number Town' },
  { id: 'math:numberline', label: 'Number line', world: 'Number Town' },
  { id: 'math:directions', label: 'Directions', world: 'Number Town' },
  { id: 'motor:fireflies', label: 'Hand-eye coordination', world: 'Mark Makers' },
  { id: 'motor:dots', label: 'Dot-to-dot control', world: 'Mark Makers' },
  { id: 'feel:faces', label: 'Naming feelings', world: 'Feelings Forest' },
]

type Tab = 'progress' | 'focus' | 'voice' | 'settings' | 'children'

const TAB_LABEL: Record<Tab, string> = { progress: 'Progress', focus: 'Focus areas', voice: 'My voice', settings: 'Settings', children: 'Children' }

export function ParentArea({ onExit, onAddChild, onPractice }: { onExit: () => void; onAddChild: () => void; onPractice: (childId: string, items: string[]) => void }) {
  const { data, profile } = useStore()
  const [tab, setTab] = useState<Tab>('progress')
  const [childId, setChildId] = useState(profile?.id ?? data.profiles[0]?.id)
  const child = data.profiles.find((p) => p.id === childId) ?? data.profiles[0]
  const flagged = useMemo(() => (child ? analyse(child).needsWork.length : 0), [child])

  return (
    <div className="screen parent">
      <header className="parent-bar">
        <h1>Grown-ups</h1>
        <nav className="tabs" role="tablist">
          {(['progress', 'focus', 'voice', 'settings', 'children'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? 'tab-on' : ''}`} onClick={() => setTab(t)}>
              {TAB_LABEL[t]}
              {t === 'focus' && flagged > 0 && <span className="badge">{flagged}</span>}
            </button>
          ))}
        </nav>
        <button className="link-btn" onClick={onExit}>
          Done
        </button>
      </header>
      {data.profiles.length > 1 && tab !== 'children' && tab !== 'voice' && (
        <div className="child-switch">
          {data.profiles.map((p) => (
            <button key={p.id} className={`chip ${p.id === child?.id ? 'chip-on' : ''}`} onClick={() => setChildId(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
      )}
      <div className="parent-body">
        {tab === 'progress' && child && <Progress p={child} flagged={flagged} onFocus={() => setTab('focus')} />}
        {tab === 'focus' && child && <FocusAreas p={child} onPractice={(items) => onPractice(child.id, items)} />}
        {tab === 'voice' && <VoiceStudio />}
        {tab === 'settings' && child && <SettingsPanel p={child} />}
        {tab === 'children' && <Children onAddChild={onAddChild} />}
      </div>
    </div>
  )
}

function Progress({ p, flagged, onFocus }: { p: Profile; flagged: number; onFocus: () => void }) {
  const today = localDate(Date.now())
  const week = Array.from({ length: 7 }, (_, i) => localDate(Date.now() - i * 864e5)).reduce((t, d) => t + (p.usage[d] ?? 0), 0)
  const known = SOUNDS.filter((s) => ['known', 'mastered'].includes(cardState(p.skills[soundSkill(s.id)])))
  const learning = SOUNDS.filter((s) => cardState(p.skills[soundSkill(s.id)]) === 'learning')
  const traced = ALL_SHAPES.filter((s) => p.skills[`trace:${s.id}`])
  const tip = useMemo(() => TALK_TOGETHER[new Date().getDate() % TALK_TOGETHER.length], [])
  const drawings = useMemo(() => loadGallery(p.id), [p.id])
  const set = currentSet(p)

  return (
    <div className="progress">
      <section className="card summary">
        <Monster look={p.monster} size={72} />
        <div>
          <h2>{p.name}, age {p.age}</h2>
          <p>
            {p.phonicsStage === 0
              ? `${p.name} is on Tune In: listening, rhyme and robot-talk games before letters.`
              : `${p.name} knows ${known.length} sound${known.length === 1 ? '' : 's'}${learning.length ? ` and is learning ${learning.slice(0, 4).map((s) => s.grapheme).join(', ')}` : ''}. Working on set ${set} of ${MAX_SET}.`}
          </p>
          {flagged > 0 && (
            <p>
              <button className="link-btn inline" onClick={onFocus}>
                {flagged} area{flagged === 1 ? '' : 's'} to work on, with ideas to help →
              </button>
            </p>
          )}
          <p className="small">
            Played {Math.round(p.usage[today] ?? 0)} min today · {Math.round(week)} min this week · {p.sessionsCompleted} paths completed · ⭐ {p.stickers}
          </p>
        </div>
      </section>

      <section className="card">
        <h3>Talk Together today</h3>
        <p>{tip}</p>
      </section>

      <section className="card">
        <h3>Sound cards</h3>
        <div className="legend">
          {(Object.keys(STATE_TEXT) as CardState[]).map((s) => (
            <span key={s}>
              <i style={{ background: STATE_COLOUR[s] }} /> {STATE_TEXT[s]}
            </span>
          ))}
        </div>
        {Array.from({ length: MAX_SET }, (_, k) => k + 1).map((setNo) => (
          <div key={setNo} className="set-row">
            <span className="set-label">Set {setNo}</span>
            {soundsInSet(setNo).map((s) => {
              const st = cardState(p.skills[soundSkill(s.id)])
              return (
                <span key={s.id} className="tracker-card" style={{ background: STATE_COLOUR[st], color: st === 'mastered' ? '#fff' : undefined }} title={`${s.grapheme} as in ${s.keyword}: ${STATE_TEXT[st]}`}>
                  {s.grapheme}
                </span>
              )
            })}
          </div>
        ))}
      </section>

      <section className="card">
        <h3>Skills</h3>
        <table className="skills">
          <thead>
            <tr>
              <th>Skill</th>
              <th>World</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {OTHER_SKILLS.map((s) => {
              const st = cardState(p.skills[s.id])
              return (
                <tr key={s.id}>
                  <td>{s.label}</td>
                  <td>{s.world}</td>
                  <td>
                    <span className="pill" style={{ background: STATE_COLOUR[st], color: st === 'mastered' ? '#fff' : undefined }}>
                      {STATE_TEXT[st]}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Mark Makers</h3>
        <p>
          Traced {traced.length} of {ALL_SHAPES.length} shapes: {['pattern', 'letter', 'digit', 'picture'].map((k) => `${traced.filter((t) => t.kind === k).length} ${k === 'digit' ? 'numbers' : k + 's'}`).join(', ')}.
        </p>
        {drawings.length > 0 && (
          <div className="gallery gallery-small">
            {drawings.map((d) => (
              <img key={d.id} src={d.data} alt="Saved drawing" />
            ))}
          </div>
        )}
      </section>

      <SchoolReady p={p} />

      <section className="card">
        <h3>How to help at home</h3>
        <ul className="tips">
          {HOW_TO_HELP.map((t) => (
            <li key={t.title}>
              <strong>{t.title}.</strong> {t.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function SchoolReady({ p }: { p: Profile }) {
  const k = (id: string) => ['known', 'mastered'].includes(cardState(p.skills[id]))
  const singleLetters = SOUNDS.filter((s) => s.grapheme.length === 1)
  const digraphs = SOUNDS.filter((s) => s.grapheme.length > 1 && !['ff', 'll', 'ss', 'zz'].includes(s.id))
  const letterTraces = ALL_SHAPES.filter((s) => s.kind === 'letter' && k(`trace:${s.id}`)).length
  const pictureTraces = ALL_SHAPES.filter((s) => s.kind === 'picture' && k(`trace:${s.id}`)).length
  const items = [
    { label: 'Says a sound for each letter of the alphabet', done: singleLetters.every((s) => k(soundSkill(s.id))) },
    { label: 'Says at least 10 digraphs (sh, ch, ai, ee…)', done: digraphs.filter((s) => k(soundSkill(s.id))).length >= 10 },
    { label: 'Blends sounds to read simple words', done: k('read:blend') },
    { label: 'Counts objects accurately', done: k('math:count') },
    { label: 'Sees up to 5 without counting', done: k('math:subitise') },
    { label: 'Knows number bonds to 5', done: k('math:bonds') },
    { label: 'Compares groups: more and fewer', done: k('math:compare') },
    { label: 'Forms recognisable letters (10+ traced well)', done: letterTraces >= 10 },
    { label: 'Draws recognisable pictures (4+ traced well)', done: pictureTraces >= 4 },
    { label: 'Names feelings', done: k('feel:faces') },
  ]
  return (
    <section className="card">
      <h3>School-ready checklist</h3>
      <ul className="checklist">
        {items.map((i) => (
          <li key={i.label} className={i.done ? 'check-done' : ''}>
            {i.done ? '✅' : '⬜'} {i.label}
          </li>
        ))}
      </ul>
      <p className="small">Based on the end-of-Reception early learning goals. Every child develops at their own pace.</p>
    </section>
  )
}

function SettingsPanel({ p }: { p: Profile }) {
  const { updateProfile } = useStore()
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => updateProfile(p.id, (x) => ({ ...x, settings: { ...x.settings, [key]: value } }))
  const s = p.settings
  return (
    <div className="settings card">
      <label className="field">
        <span>Session length (Today's Path)</span>
        <select value={s.sessionMinutes} onChange={(e) => set('sessionMinutes', Number(e.target.value))}>
          {[5, 10, 15, 20, 30].map((m) => (
            <option key={m} value={m}>
              {m} minutes
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Daily limit</span>
        <select value={s.dailyLimitMinutes} onChange={(e) => set('dailyLimitMinutes', Number(e.target.value))}>
          {[15, 20, 30, 45, 60].map((m) => (
            <option key={m} value={m}>
              {m} minutes
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Phonics stage</span>
        <select value={p.phonicsStage} onChange={(e) => updateProfile(p.id, (x) => ({ ...x, phonicsStage: Number(e.target.value) as Profile['phonicsStage'] }))}>
          <option value={0}>0 · Tune In (listening, no letters)</option>
          <option value={1}>1 · First Sounds (s a t p …)</option>
          <option value={2}>2 · Sound Pairs (ch sh ai ee …)</option>
          <option value={3}>3 · Word Builders</option>
        </select>
      </label>
      <label className="field">
        <span>Voice accent</span>
        <select value={s.accent} onChange={(e) => set('accent', e.target.value as Settings['accent'])}>
          <option value="en-GB">UK English</option>
          <option value="en-US">US English (device voice only)</option>
        </select>
      </label>
      <label className="field">
        <span>Speech checking (Say it games)</span>
        <select value={s.speech ?? 'device'} onChange={(e) => set('speech', e.target.value as Settings['speech'])}>
          <option value="device">On this device only (private)</option>
          <option value="online">Allow the browser's online service</option>
          <option value="off">Off: a grown-up listens and taps</option>
        </select>
      </label>
      <p className="small">
        {s.speech === 'online'
          ? "Your child's voice may be sent to the browser maker (for example Google or Apple) to be turned into text. Nothing is kept by Sprout."
          : s.speech === 'off'
            ? 'Say it games record and play back your child, and you tap 👍 or 🔁.'
            : "Words are checked on the device when the browser can. If it can't, a grown-up listens and taps 👍 or 🔁. Nothing leaves the device."}
      </p>
      <label className="toggle">
        <input type="checkbox" checked={s.sound} onChange={(e) => set('sound', e.target.checked)} /> Voice and sounds on
      </label>
      <label className="toggle">
        <input type="checkbox" checked={s.leftHanded} onChange={(e) => set('leftHanded', e.target.checked)} /> Left-handed (tracing model moves to the right)
      </label>
      <label className="toggle">
        <input type="checkbox" checked={s.reducedMotion} onChange={(e) => set('reducedMotion', e.target.checked)} /> Reduced motion (calmer animations)
      </label>
      <p className="small">Age: {p.age}. Settings are saved on this device only.</p>
    </div>
  )
}

function Children({ onAddChild }: { onAddChild: () => void }) {
  const { data, deleteProfile } = useStore()
  const [confirm, setConfirm] = useState<string | null>(null)
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `sprout-data-${localDate(Date.now())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <div className="card">
      <ul className="children">
        {data.profiles.map((p) => (
          <li key={p.id}>
            <Monster look={p.monster} size={48} />
            <span>
              {p.name}, age {p.age}
            </span>
            {confirm === p.id ? (
              <>
                <button className="danger-btn" onClick={() => deleteProfile(p.id)}>
                  Delete {p.name} and all progress
                </button>
                <button className="link-btn" onClick={() => setConfirm(null)}>
                  Keep
                </button>
              </>
            ) : (
              <button className="link-btn" onClick={() => setConfirm(p.id)}>
                Delete…
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="row-btns">
        <button className="big-btn small-btn" onClick={onAddChild}>
          ➕ Add a child
        </button>
        <button className="big-btn small-btn alt" onClick={exportData}>
          ⬇️ Export all data
        </button>
      </div>
      <p className="small">Privacy: Sprout stores only first names, ages and learning progress, on this device. There are no ads, accounts or tracking.</p>
    </div>
  )
}
