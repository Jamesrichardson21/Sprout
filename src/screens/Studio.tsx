// "My voice": a grown-up records their own voice for the letter sounds, words
// and sentences in Sprout, right here in the app. Recordings stay on this
// device (IndexedDB) and replace the built-in voice wherever they exist.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../components/Pic'
import { SOUNDS } from '../data/sounds'
import { PICTURES } from '../data/pictures'
import { ALIEN_WORDS, BLEND_WORDS } from '../data/words'
import { playBlob, playBuiltIn, refreshMyVoice, setUseMyVoice, stop, usingMyVoice } from '../lib/speech'
import { MicError, allRecordings, deleteRecording, micState, recordClip, saveRecording, tidyClip } from '../lib/voice'

/** The full app, for when a preview page blocks the microphone. */
export const FULL_APP_URL = 'https://jamesrichardson21.github.io/Sprout/'

type Kind = 'sound' | 'picture' | 'alien' | 'word' | 'phrase'
interface Item {
  key: string
  text: string
  kind: Kind
  file: string
  hint?: string
}

const KINDS: { id: Kind; label: string; help: string }[] = [
  { id: 'sound', label: 'Letter sounds', help: 'Say the pure sound, not the letter name: “mmm” not “em”, “t” not “tuh”. Hold the stretchy ones.' },
  { id: 'picture', label: 'Picture words', help: 'The words children see as pictures and read. Say each one clearly, once.' },
  { id: 'alien', label: 'Alien words', help: 'Made-up words for Silly or Real. Read them exactly as they are spelled.' },
  { id: 'word', label: 'Other words', help: 'Single words used to build sentences the app has no recording for.' },
  { id: 'phrase', label: 'Sentences', help: 'Everything the app says. Read in a warm, slow, cheerful voice.' },
]

const PAGE = 40

let scriptCache: Promise<Item[]> | null = null
function loadScript(): Promise<Item[]> {
  scriptCache ??= fetch('./audio/script.json')
    .then((r) => (r.ok ? (r.json() as Promise<Item[]>) : []))
    .catch(() => [])
  return scriptCache
}

/** The picture for a letter sound or word, when it has one. */
const PIC_FOR: Record<string, string> = Object.fromEntries([
  ...PICTURES.map((p) => [p.word, p.emoji]),
  ...BLEND_WORDS.map((w) => [w.word, w.emoji]),
  ...SOUNDS.map((s) => [s.keyword, s.emoji]),
  ...SOUNDS.map((s) => [`phoneme:${s.id}`, s.emoji]),
  ...ALIEN_WORDS.map((w) => [`alien ${w.word}`, w.emoji]),
])

function csvOf(items: Item[]): string {
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  return ['file,say,notes', ...items.map((i) => [i.file, i.text, i.hint ?? ''].map(cell).join(','))].join('\n')
}

function micMessage(e: unknown): string {
  return e instanceof MicError && e.message === 'denied'
    ? 'The microphone was blocked. Allow it for this site in your browser settings, then try again.'
    : 'No microphone was found on this device.'
}

// ---------------------------------------------------------------------------
// Record one item after another: see it, hear the app, record, check, keep.
function Recorder({ items, startAt, mine, onSaved, onClose, onMicError }: {
  items: Item[]
  startAt: number
  mine: Map<string, Blob>
  onSaved: () => Promise<void>
  onClose: () => void
  onMicError: (e: unknown) => void
}) {
  const [i, setI] = useState(startAt)
  const [state, setState] = useState<'ready' | 'recording' | 'check'>('ready')
  const [clip, setClip] = useState<Blob | null>(null)
  const [level, setLevel] = useState(0)
  const abort = useRef<AbortController | null>(null)
  const box = useRef<HTMLElement>(null)
  const item = items[i]
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    return () => abort.current?.abort()
  }, [])

  const go = (n: number) => {
    abort.current?.abort()
    stop()
    setClip(null)
    setState('ready')
    if (n >= items.length) return onClose()
    setI(Math.max(0, n))
  }

  const record = async () => {
    if (state === 'recording') {
      abort.current?.abort()
      return
    }
    stop()
    setState('recording')
    abort.current = new AbortController()
    try {
      const raw = await recordClip({ maxMs: item.kind === 'phrase' ? 10000 : 5000, onLevel: setLevel, signal: abort.current.signal })
      const tidy = await tidyClip(raw)
      setClip(tidy)
      setState('check')
      await playBlob(tidy)
    } catch (e) {
      setState('ready')
      onMicError(e)
    } finally {
      setLevel(0)
    }
  }

  const keep = async () => {
    if (!clip) return
    await saveRecording(item.key, clip)
    await onSaved()
    go(i + 1)
  }

  const pic = PIC_FOR[item.key]
  const have = mine.get(item.key)

  return (
    <section className="card recorder" ref={box}>
      <div className="recorder-top">
        <button className="link-btn" onClick={onClose}>
          ← All items
        </button>
        <span className="small">
          {i + 1} of {items.length}
        </span>
      </div>
      <div className="recorder-item">
        {pic && (
          <span className="recorder-pic">
            <Pic e={pic} />
          </span>
        )}
        <strong className={item.kind === 'sound' ? 'recorder-grapheme' : 'recorder-text'}>{item.text}</strong>
        {item.hint && <span className="small">{item.hint}</span>}
        {have && state !== 'check' && <span className="recorder-done">✓ Recorded</span>}
      </div>
      <div className="recorder-actions">
        <button className="btn-secondary" onClick={() => void playBuiltIn(item.key)}>
          🔈 Hear the app
        </button>
        {have && state !== 'check' && (
          <button className="btn-secondary" onClick={() => void playBlob(have)}>
            ▶ Hear mine
          </button>
        )}
      </div>
      {state === 'check' && clip ? (
        <div className="recorder-check">
          <button className="btn-secondary" onClick={() => void playBlob(clip)}>
            ▶ Play it back
          </button>
          <button className="btn-secondary" onClick={() => void record()}>
            🔁 Record again
          </button>
          <button className="btn-primary" onClick={() => void keep()}>
            ✓ Keep, next
          </button>
        </div>
      ) : (
        <button className={`record-big ${state === 'recording' ? 'record-on' : ''}`} onClick={() => void record()} style={{ ['--level' as string]: level }}>
          <span className="record-dot" />
          {state === 'recording' ? 'Listening… tap to stop' : have ? 'Record again' : 'Tap, then say it'}
        </button>
      )}
      <div className="recorder-nav">
        <button className="link-btn" onClick={() => go(i - 1)} disabled={i === 0}>
          ◀ Back
        </button>
        <button className="link-btn" onClick={() => go(i + 1)}>
          Skip ▶
        </button>
      </div>
      <p className="small">Recording stops by itself when you go quiet, and the silence at each end is trimmed for you.</p>
    </section>
  )
}

// ---------------------------------------------------------------------------
export function VoiceStudio() {
  const [script, setScript] = useState<Item[] | null>(null)
  const [mine, setMine] = useState<Map<string, Blob>>(new Map())
  const [kind, setKind] = useState<Kind>('sound')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [use, setUse] = useState(usingMyVoice)
  const [busy, setBusy] = useState<string | null>(null)
  const [level, setLevel] = useState(0)
  const [note, setNote] = useState('')
  const [listText, setListText] = useState<string | null>(null)
  const [session, setSession] = useState<{ items: Item[]; start: number } | null>(null)
  const mic = useMemo(() => micState(), [])
  const [micBlocked, setMicBlocked] = useState(mic !== 'ok')
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    void loadScript().then(setScript)
    void allRecordings().then(setMine)
    return () => {
      abort.current?.abort()
      stop()
    }
  }, [])

  const byFile = useMemo(() => new Map((script ?? []).map((i) => [i.file, i])), [script])
  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (script ?? []).filter((i) => (q ? i.text.toLowerCase().includes(q) || i.file.includes(q) : i.kind === kind))
  }, [script, kind, query])

  const reload = async () => {
    setMine(await allRecordings())
    await refreshMyVoice()
  }

  const onMicError = (e: unknown) => {
    if (!(e instanceof MicError)) return
    setMicBlocked(true)
    setSession(null)
    setNote(micMessage(e))
  }

  const record = async (item: Item) => {
    if (busy) {
      abort.current?.abort()
      return
    }
    stop()
    setBusy(item.key)
    abort.current = new AbortController()
    try {
      const raw = await recordClip({ maxMs: item.kind === 'phrase' ? 10000 : 5000, onLevel: setLevel, signal: abort.current.signal })
      const tidy = await tidyClip(raw)
      await saveRecording(item.key, tidy)
      await reload()
      setNote(`Saved “${item.text}”.`)
      void playBlob(tidy)
    } catch (e) {
      onMicError(e)
    } finally {
      setBusy(null)
      setLevel(0)
    }
  }

  const uploadOne = async (item: Item, files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    await saveRecording(item.key, await tidyClip(f))
    await reload()
    setNote(`Saved “${item.text}” from ${f.name}.`)
  }

  const uploadMany = async (files: FileList | null) => {
    if (!files?.length) return
    let used = 0
    const unknown: string[] = []
    for (const f of Array.from(files)) {
      const item = byFile.get(f.name.replace(/\.[^.]+$/, '').toLowerCase())
      if (!item) {
        unknown.push(f.name)
        continue
      }
      await saveRecording(item.key, await tidyClip(f))
      used++
    }
    await reload()
    setNote(`Added ${used} recording${used === 1 ? '' : 's'}.${unknown.length ? ` No match for: ${unknown.slice(0, 8).join(', ')}${unknown.length > 8 ? '…' : ''}.` : ''}`)
  }

  const remove = async (item: Item) => {
    await deleteRecording(item.key)
    await reload()
  }

  const copyList = async () => {
    const text = csvOf(items)
    try {
      await navigator.clipboard.writeText(text)
      setNote(`Copied ${items.length} lines.`)
      setListText(null)
    } catch {
      setListText(text)
    }
  }

  const startSession = () => {
    stop()
    const first = items.findIndex((i) => !mine.has(i.key))
    setSession({ items, start: first < 0 ? 0 : first })
  }

  const counts = useMemo(() => {
    const out = {} as Record<Kind, [number, number]>
    for (const k of KINDS) out[k.id] = [0, 0]
    for (const i of script ?? []) {
      out[i.kind][1]++
      if (mine.has(i.key)) out[i.kind][0]++
    }
    return out
  }, [script, mine])

  if (!script) return <div className="card">Loading the recording list…</div>
  if (script.length === 0) return <div className="card">The recording list isn't available in this build.</div>

  const current = KINDS.find((k) => k.id === kind)!
  const left = items.filter((i) => !mine.has(i.key)).length

  return (
    <div className="studio">
      <section className="card">
        <h3>My voice</h3>
        <p>Record your own voice for the letter sounds and words. Your child will hear you instead of the built-in voice wherever you've recorded. Recordings are kept on this device only.</p>
        <label className="toggle">
          <input type="checkbox" checked={use} onChange={(e) => (setUseMyVoice(e.target.checked), setUse(e.target.checked))} /> Use my recordings ({mine.size} so far)
        </label>
        {micBlocked && (
          <div className="studio-warn">
            {mic === 'blocked' ? (
              <>
                <strong>This preview page isn't allowed to use the microphone.</strong> Open the full app to record your voice:{' '}
                <a href={FULL_APP_URL} target="_blank" rel="noreferrer">
                  {FULL_APP_URL.replace('https://', '')}
                </a>
              </>
            ) : (
              note || "The microphone isn't available on this device."
            )}
          </div>
        )}
        {note && !micBlocked && (
          <p className="studio-note" role="status">
            {note}
          </p>
        )}
      </section>

      {session ? (
        <Recorder items={session.items} startAt={session.start} mine={mine} onSaved={reload} onClose={() => setSession(null)} onMicError={onMicError} />
      ) : (
        <section className="card">
          <div className="studio-tabs" role="tablist">
            {KINDS.map((k) => (
              <button
                key={k.id}
                role="tab"
                aria-selected={!query && kind === k.id}
                className={`chip ${!query && kind === k.id ? 'chip-on' : ''}`}
                onClick={() => {
                  setKind(k.id)
                  setQuery('')
                  setShown(PAGE)
                }}
              >
                {k.label} <span className="chip-count">{counts[k.id][0]}/{counts[k.id][1]}</span>
              </button>
            ))}
          </div>
          {!query && <p className="small">{current.help}</p>}
          {!micBlocked && !query && (
            <button className="record-big record-start" onClick={startSession}>
              <span className="record-dot" />
              {left === items.length ? `Record the ${current.label.toLowerCase()} one by one` : left > 0 ? `Carry on recording (${left} left)` : 'Go through them again'}
            </button>
          )}
          <input className="studio-search" type="search" placeholder="Find a letter, word or sentence…" value={query} onChange={(e) => (setQuery(e.target.value), setShown(PAGE))} />
          <ul className="studio-items">
            {items.slice(0, shown).map((item) => {
              const have = mine.get(item.key)
              const recording = busy === item.key
              return (
                <li key={item.key} className={have ? 'have' : ''}>
                  <div className="studio-text">
                    <strong className={item.kind === 'sound' ? 'studio-grapheme' : ''}>{item.text}</strong>
                    {item.hint && <span className="small">{item.hint}</span>}
                  </div>
                  <div className="studio-actions">
                    <button className="icon-btn" onClick={() => void playBuiltIn(item.key)} aria-label={`Hear the app say ${item.text}`} title="Hear the app">
                      🔈
                    </button>
                    {!micBlocked ? (
                      <button className={`icon-btn rec ${recording ? 'rec-on' : ''}`} onClick={() => void record(item)} disabled={!!busy && !recording} aria-label={recording ? 'Stop recording' : `Record ${item.text}`} style={{ ['--level' as string]: recording ? level : 0 }} title={recording ? 'Stop' : 'Record'}>
                        {recording ? '⏹' : '🎤'}
                      </button>
                    ) : (
                      <label className="icon-btn file-btn" title="Add a recording" aria-label={`Add a recording of ${item.text}`}>
                        ⬆
                        <input type="file" accept="audio/*" onChange={(e) => void uploadOne(item, e.target.files).then(() => (e.target.value = ''))} />
                      </label>
                    )}
                    {have && (
                      <>
                        <button className="icon-btn mine" onClick={() => void playBlob(have)} aria-label={`Hear my recording of ${item.text}`} title="Hear mine">
                          ▶
                        </button>
                        <button className="icon-btn" onClick={() => void remove(item)} aria-label={`Delete my recording of ${item.text}`} title="Delete mine">
                          🗑
                        </button>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          {items.length > shown && (
            <button className="btn-secondary" onClick={() => setShown(shown + PAGE)}>
              Show more ({items.length - shown} left)
            </button>
          )}
          {items.length === 0 && <p className="small">Nothing matches “{query}”.</p>}
        </section>
      )}

      <details className="card studio-more">
        <summary>Other ways to add recordings</summary>
        <p className="small">Recorded somewhere else? Name each file as in the list (for example sound-sh.m4a, chair.m4a) and add them all at once.</p>
        <div className="studio-bulk">
          <label className="btn-secondary file-btn">
            Add files…
            <input type="file" accept="audio/*" multiple onChange={(e) => void uploadMany(e.target.files).then(() => (e.target.value = ''))} />
          </label>
          <button className="btn-secondary" onClick={() => void copyList()}>
            Copy the list
          </button>
        </div>
        {listText && <textarea className="studio-list" readOnly value={listText} onFocus={(e) => e.target.select()} rows={6} aria-label="Recording list" />}
      </details>
    </div>
  )
}
