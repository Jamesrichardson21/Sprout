// Microphone, speech recognition and the grown-up's own voice recordings.
//
// - recordClip(): records until the speaker goes quiet (MediaRecorder).
// - recognise(): Web Speech recognition. "device" mode only runs if the
//   browser can recognise on the device; "online" lets the browser use its
//   cloud service (a grown-up has to turn that on).
// - Recordings live in IndexedDB on this device and replace the built-in
//   voice clip with the same key (see speech.ts).

export type MicState = 'ok' | 'unsupported' | 'blocked'
export type SpeechMode = 'off' | 'device' | 'online'

export function micState(): MicState {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return 'unsupported'
  if (typeof window !== 'undefined' && !window.isSecureContext) return 'blocked'
  const policy = (document as Document & { featurePolicy?: { allowsFeature: (f: string) => boolean } }).featurePolicy
  if (policy && !policy.allowsFeature('microphone')) return 'blocked'
  return 'ok'
}

export class MicError extends Error {}

/** Record one utterance: stops ~0.7 s after the speaker goes quiet, or at maxMs. */
export async function recordClip(opts: { maxMs?: number; onLevel?: (level: number) => void; signal?: AbortSignal } = {}): Promise<Blob> {
  const maxMs = opts.maxMs ?? 4000
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  } catch (e) {
    throw new MicError(e instanceof DOMException && e.name === 'NotAllowedError' ? 'denied' : 'unavailable')
  }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t))
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)

  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(analyser)
  const buf = new Float32Array(analyser.fftSize)

  return new Promise((resolve) => {
    let spoke = false
    let quietSince = 0
    const t0 = performance.now()
    const finish = () => {
      if (rec.state !== 'inactive') rec.stop()
    }
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      void ctx.close()
      resolve(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }))
    }
    const tick = () => {
      if (rec.state === 'inactive') return
      analyser.getFloatTimeDomainData(buf)
      const rms = Math.sqrt(buf.reduce((t, v) => t + v * v, 0) / buf.length)
      opts.onLevel?.(Math.min(1, rms * 8))
      const now = performance.now()
      if (rms > 0.03) {
        spoke = true
        quietSince = now
      }
      if ((spoke && now - quietSince > 700) || now - t0 > maxMs) return finish()
      requestAnimationFrame(tick)
    }
    opts.signal?.addEventListener('abort', finish)
    rec.start()
    requestAnimationFrame(tick)
  })
}

// ---------------------------------------------------------------------------
// Speech recognition
type Recognition = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  processLocally?: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: unknown) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type RecognitionCtor = (new () => Recognition) & {
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>
}

function ctor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** Can we recognise speech in this mode right now? */
export async function canRecognise(mode: SpeechMode, lang: string): Promise<boolean> {
  const C = ctor()
  if (!C || mode === 'off' || micState() !== 'ok') return false
  if (mode === 'online') return true
  // On-device only: newer Chrome can report whether a local model is ready.
  if (typeof C.available !== 'function') return false
  try {
    return (await C.available({ langs: [lang], processLocally: true })) === 'available'
  } catch {
    return false
  }
}

/** Listen for one short phrase and return what was heard (best guesses first). */
export function recognise(mode: SpeechMode, lang: string, maxMs = 5000): Promise<string[]> {
  const C = ctor()
  if (!C) return Promise.resolve([])
  return new Promise((resolve) => {
    const r = new C()
    r.lang = lang
    r.interimResults = false
    r.maxAlternatives = 5
    if (mode === 'device') r.processLocally = true
    let out: string[] = []
    const timer = setTimeout(() => r.stop(), maxMs)
    r.onresult = (e) => {
      const alts = e.results[0]
      out = Array.from({ length: alts.length }, (_, i) => alts[i].transcript.toLowerCase().trim())
    }
    r.onerror = () => undefined
    r.onend = () => {
      clearTimeout(timer)
      resolve(out)
    }
    try {
      r.start()
    } catch {
      clearTimeout(timer)
      resolve([])
    }
  })
}

const SOUNDS_LIKE: Record<string, string[]> = {
  sun: ['son'], bee: ['be', 'b'], pear: ['pair', 'pare'], tail: ['tale'], night: ['knight'], rain: ['reign', 'rein'],
  hair: ['hare'], four: ['for'], two: ['to', 'too'], eight: ['ate'], see: ['sea'], ten: ['10'], six: ['6'], in: ['inn'],
  but: ['butt'], so: ['sew', 'sow'], no: ['know'], be: ['bee'], we: ['wee'], you: ['u', 'ewe'], I: ['eye', 'i'], cow: ['ciao'],
}

/** Did the child say this word? Accepts sound-alike words ("son" for "sun"). */
export function heardWord(heard: string[], word: string): boolean {
  const ok = new Set([word.toLowerCase(), ...(SOUNDS_LIKE[word] ?? [])])
  return heard.some((h) => h.split(/[^a-z0-9']+/).some((t) => ok.has(t)))
}

// ---------------------------------------------------------------------------
// The grown-up's own recordings (IndexedDB)
const DB = 'sprout-voice'
const STORE = 'clips'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no indexedDB'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function allRecordings(): Promise<Map<string, Blob>> {
  try {
    const db = await openDb()
    return await new Promise((resolve) => {
      const out = new Map<string, Blob>()
      const cur = db.transaction(STORE).objectStore(STORE).openCursor()
      cur.onsuccess = () => {
        const c = cur.result
        if (!c) return resolve(out)
        out.set(String(c.key), c.value as Blob)
        c.continue()
      }
      cur.onerror = () => resolve(out)
    })
  } catch {
    return new Map()
  }
}

/**
 * Tidy a recording: trim the quiet before and after, even out the volume and
 * store it as a small WAV (plays everywhere, including Safari). Falls back to
 * the original if the browser can't decode it.
 */
export async function tidyClip(blob: Blob): Promise<Blob> {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer())
    void ctx.close()
    const rate = 22050
    const off = new OfflineAudioContext(1, Math.ceil(audio.duration * rate), rate)
    const src = off.createBufferSource()
    src.buffer = audio
    src.connect(off.destination)
    src.start()
    const mono = (await off.startRendering()).getChannelData(0)
    let peak = 0
    for (const v of mono) peak = Math.max(peak, Math.abs(v))
    if (peak < 0.01) return blob
    const gate = peak * 0.06
    let a = mono.findIndex((v) => Math.abs(v) > gate)
    let b = mono.length - 1
    while (b > a && Math.abs(mono[b]) <= gate) b--
    a = Math.max(0, a - Math.round(rate * 0.04))
    b = Math.min(mono.length, b + Math.round(rate * 0.12))
    const gain = 0.9 / peak
    const n = b - a
    const out = new DataView(new ArrayBuffer(44 + n * 2))
    const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
    str(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ')
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true)
    out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true)
    str(36, 'data'); out.setUint32(40, n * 2, true)
    for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, mono[a + i] * gain)) * 32767, true)
    return new Blob([out.buffer], { type: 'audio/wav' })
  } catch {
    return blob
  }
}

export const saveRecording = (key: string, blob: Blob) => tx('readwrite', (s) => s.put(blob, key))
export const deleteRecording = (key: string) => tx('readwrite', (s) => s.delete(key))

/** File name for a clip key: "phoneme:sh" -> "sound-sh", "find the word the" -> "find-the-word-the". */
export function fileSlug(key: string): string {
  return key.replace(/^phoneme:/, 'sound-').replace(/'/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
}
