// "My voice": a grown-up records (or uploads) their own voice for the sounds,
// words and sentences in Sprout. Recordings stay on this device (IndexedDB)
// and replace the built-in voice wherever they exist.

import { useEffect, useMemo, useRef, useState } from 'react'
import { playBlob, playBuiltIn, refreshMyVoice, setUseMyVoice, stop, usingMyVoice } from '../lib/speech'
import { MicError, allRecordings, deleteRecording, micState, recordClip, saveRecording, tidyClip } from '../lib/voice'

type Kind = 'sound' | 'picture' | 'alien' | 'word' | 'phrase'
interface Item {
  key: string
  text: string
  kind: Kind
  file: string
  hint?: string
}

const KINDS: { id: Kind; label: string; help: string }[] = [
  { id: 'sound', label: 'Sounds', help: 'Say the pure sound, not the letter name: “mmm” not “em”, “t” not “tuh”. Hold the stretchy ones.' },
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

function csvOf(items: Item[]): string {
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  return ['file,say,notes', ...items.map((i) => [i.file, i.text, i.hint ?? ''].map(cell).join(','))].join('\n')
}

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

  const save = async (key: string, blob: Blob) => {
    await saveRecording(key, await tidyClip(blob))
    await reload()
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
      const blob = await recordClip({ maxMs: item.kind === 'phrase' ? 10000 : 5000, onLevel: setLevel, signal: abort.current.signal })
      await save(item.key, blob)
      setNote(`Saved “${item.text}”.`)
    } catch (e) {
      if (e instanceof MicError) {
        setMicBlocked(true)
        setNote(e.message === 'denied' ? 'The microphone was blocked. Allow it in your browser settings, or upload recordings instead.' : 'No microphone was found. You can upload recordings instead.')
      }
    } finally {
      setBusy(null)
      setLevel(0)
    }
  }

  const uploadOne = async (item: Item, files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    await save(item.key, f)
    setNote(`Saved “${item.text}” from ${f.name}.`)
  }

  const uploadMany = async (files: FileList | null) => {
    if (!files?.length) return
    let used = 0
    const unknown: string[] = []
    for (const f of Array.from(files)) {
      const stem = f.name.replace(/\.[^.]+$/, '').toLowerCase()
      const item = byFile.get(stem)
      if (!item) {
        unknown.push(f.name)
        continue
      }
      await saveRecording(item.key, await tidyClip(f))
      used++
    }
    await reload()
    setNote(`Added ${used} recording${used === 1 ? '' : 's'}.${unknown.length ? ` No match for: ${unknown.slice(0, 8).join(', ')}${unknown.length > 8 ? '…' : ''} (check the file names against the list).` : ''}`)
  }

  const remove = async (item: Item) => {
    await deleteRecording(item.key)
    await reload()
  }

  const copyList = async () => {
    const text = csvOf(items)
    try {
      await navigator.clipboard.writeText(text)
      setNote(`Copied ${items.length} lines. Paste them into Notes or a spreadsheet.`)
      setListText(null)
    } catch {
      setListText(text)
    }
  }

  const toggleUse = (on: boolean) => {
    setUseMyVoice(on)
    setUse(on)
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

  const help = KINDS.find((k) => k.id === kind)!.help

  return (
    <div className="studio">
      <section className="card">
        <h3>My voice</h3>
        <p>
          Record your own voice for the sounds, words and sentences. Your recordings are used instead of the built-in voice wherever you've made one. They are kept on this device only.
        </p>
        <label className="toggle">
          <input type="checkbox" checked={use} onChange={(e) => toggleUse(e.target.checked)} /> Use my recordings ({mine.size} so far)
        </label>
        {micBlocked && (
          <p className="studio-warn">
            The microphone isn't available here{mic === 'blocked' ? ' (this page isn’t allowed to use it, for example inside a preview)' : ''}. You can still record on your phone's voice memo app and upload the files below.
          </p>
        )}
        <div className="studio-bulk">
          <label className="btn-secondary file-btn">
            Upload many files…
            <input type="file" accept="audio/*" multiple onChange={(e) => void uploadMany(e.target.files).then(() => (e.target.value = ''))} />
          </label>
          <button className="btn-secondary" onClick={() => void copyList()}>
            Copy this list
          </button>
        </div>
        <p className="small">For bulk upload, name each file as in the list (for example sound-sh.m4a, chair.m4a). Any audio format your device records works.</p>
        {listText && <textarea className="studio-list" readOnly value={listText} onFocus={(e) => e.target.select()} rows={6} aria-label="Recording list" />}
        {note && (
          <p className="studio-note" role="status">
            {note}
          </p>
        )}
      </section>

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
        <input className="studio-search" type="search" placeholder="Find a word or sentence…" value={query} onChange={(e) => (setQuery(e.target.value), setShown(PAGE))} />
        {!query && <p className="small">{help}</p>}
        <ul className="studio-items">
          {items.slice(0, shown).map((item) => {
            const have = mine.get(item.key)
            const recording = busy === item.key
            return (
              <li key={item.key} className={have ? 'have' : ''}>
                <div className="studio-text">
                  <strong className={item.kind === 'sound' ? 'studio-grapheme' : ''}>{item.text}</strong>
                  {item.hint && <span className="small">{item.hint}</span>}
                  <span className="studio-file">{item.file}</span>
                </div>
                <div className="studio-actions">
                  <button className="icon-btn" onClick={() => void playBuiltIn(item.key)} aria-label={`Hear the app say ${item.text}`} title="Hear the app">
                    🔈
                  </button>
                  {!micBlocked && (
                    <button className={`icon-btn rec ${recording ? 'rec-on' : ''}`} onClick={() => void record(item)} disabled={!!busy && !recording} aria-label={recording ? 'Stop recording' : `Record ${item.text}`} style={{ ['--level' as string]: recording ? level : 0 }} title={recording ? 'Stop' : 'Record'}>
                      {recording ? '⏹' : '🎤'}
                    </button>
                  )}
                  <label className="icon-btn file-btn" title="Upload a file" aria-label={`Upload a recording of ${item.text}`}>
                    ⬆
                    <input type="file" accept="audio/*" onChange={(e) => void uploadOne(item, e.target.files).then(() => (e.target.value = ''))} />
                  </label>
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
    </div>
  )
}
