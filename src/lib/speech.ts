// All audio: pre-recorded speech, pure phonics sounds and sound effects.
//
// Clips come from two packs built by tools/render-audio.py:
//   audio/voice.mp3 + voice.json  every spoken line, word and phonics sound
//   audio/sfx.mp3   + sfx.json    interface sound effects (CC0, uisfx)
// They play through <audio> elements, which work in Android WebViews (no
// speech synthesis there) and ignore the iPhone silent switch. The device's
// own voice is only a fallback, e.g. for a child's name.

import { SOUND_BY_ID } from '../data/sounds'
import { norm } from '../audio/norm'
import { allRecordings } from './voice'

export type Accent = 'en-GB' | 'en-US'

interface Pack {
  index: Record<string, [number, number]>
  data: ArrayBuffer
}

let accent: Accent = 'en-GB'
let muted = false
let voicePack: Pack | null = null
let sfxPack: Pack | null = null
const urls = new Map<string, string>()

// ---------------------------------------------------------------------------
// Loading
async function loadPack(name: string): Promise<Pack | null> {
  try {
    const [idx, bin] = await Promise.all([fetch(`./audio/${name}.json`), fetch(`./audio/${name}.mp3`)])
    if (!idx.ok || !bin.ok) return null
    return { index: await idx.json(), data: await bin.arrayBuffer() }
  } catch {
    return null
  }
}

let ready: Promise<void> | null = null
export function loadAudio(): Promise<void> {
  if (!ready) {
    ready = Promise.all([loadPack('voice'), loadPack('sfx'), refreshMyVoice().catch(() => undefined)]).then(([v, s]) => {
      voicePack = v
      sfxPack = s
    })
  }
  return ready
}

// The grown-up's own recordings ("My voice"), which replace built-in clips.
const custom = new Map<string, string>()
let useCustom = readUseCustom()

function readUseCustom(): boolean {
  try {
    return localStorage.getItem('sprout:useMyVoice') !== 'false'
  } catch {
    return true
  }
}

export function setUseMyVoice(on: boolean): void {
  useCustom = on
  try {
    localStorage.setItem('sprout:useMyVoice', String(on))
  } catch {
    /* ignore */
  }
}

export function usingMyVoice(): boolean {
  return useCustom
}

/** Reload recordings from the device (call after recording or deleting). */
export async function refreshMyVoice(): Promise<Set<string>> {
  for (const url of custom.values()) URL.revokeObjectURL(url)
  custom.clear()
  if (typeof URL.createObjectURL !== 'function') return new Set()
  for (const [key, blob] of await allRecordings()) custom.set(key, URL.createObjectURL(blob))
  return new Set(custom.keys())
}

function clipUrl(pack: Pack | null, key: string): string | undefined {
  if (pack === voicePack && useCustom && custom.has(key)) return custom.get(key)
  if (!pack) return undefined
  const id = `${pack === sfxPack ? 's' : 'v'}:${key}`
  const cached = urls.get(id)
  if (cached) return cached
  const entry = pack.index[key]
  if (!entry || typeof Blob === 'undefined' || typeof URL.createObjectURL !== 'function') return undefined
  const url = URL.createObjectURL(new Blob([pack.data.slice(entry[0], entry[0] + entry[1])], { type: 'audio/mpeg' }))
  urls.set(id, url)
  return url
}

export function hasClip(text: string): boolean {
  return !!voicePack?.index[norm(text)]
}

/** Play a clip by key, preferring the grown-up's recording; returns false if there is none. */
export async function playClipKey(key: string): Promise<boolean> {
  stop()
  const my = token
  await Promise.race([loadAudio(), wait(2500)])
  const url = clipUrl(voicePack, key)
  return url ? playUrl(url, my) : false
}

/** Play the built-in clip only (ignores the grown-up's recordings). */
export async function playBuiltIn(key: string): Promise<boolean> {
  stop()
  const my = token
  await Promise.race([loadAudio(), wait(2500)])
  const entry = voicePack?.index[key]
  if (!voicePack || !entry) return false
  const url = URL.createObjectURL(new Blob([voicePack.data.slice(entry[0], entry[0] + entry[1])], { type: 'audio/mpeg' }))
  const ok = await playUrl(url, my)
  URL.revokeObjectURL(url)
  return ok
}

/** Play any audio blob (e.g. the child's own recording). */
export async function playBlob(blob: Blob): Promise<void> {
  stop()
  const my = token
  const url = URL.createObjectURL(blob)
  await playUrl(url, my)
  URL.revokeObjectURL(url)
}

// ---------------------------------------------------------------------------
// Players and the first-tap unlock (mobile browsers only allow audio after a tap)
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='
const canAudio = typeof Audio !== 'undefined' && typeof window !== 'undefined' && !/jsdom/i.test(navigator.userAgent)
const voiceEl: HTMLAudioElement | null = canAudio ? new Audio() : null
const sfxEls: HTMLAudioElement[] = canAudio ? [new Audio(), new Audio(), new Audio()] : []
let sfxNext = 0
let unlocked = false
let blocked = false
const listeners = new Set<(blocked: boolean) => void>()

export function onAudioBlocked(cb: (blocked: boolean) => void): () => void {
  listeners.add(cb)
  cb(blocked)
  return () => listeners.delete(cb)
}

function setBlocked(b: boolean) {
  if (blocked !== b) {
    blocked = b
    listeners.forEach((cb) => cb(b))
  }
}

/** Call from a tap. Primes every audio element so later playback is allowed. */
export function unlockAudio(): void {
  if (!canAudio) return
  void loadAudio()
  const els = [voiceEl!, ...sfxEls]
  for (const el of els) {
    if (!el.src || el.src === SILENT || !unlocked) {
      el.src = SILENT
      el.play().then(
        () => {
          unlocked = true
          setBlocked(false)
        },
        () => undefined,
      )
    }
  }
  // Wake the device voice too (iOS needs this inside a tap).
  const s = synth()
  if (s && !unlocked) {
    const u = new SpeechSynthesisUtterance('')
    u.volume = 0
    s.speak(u)
  }
}

if (canAudio) {
  const prime = () => {
    unlockAudio()
    if (unlocked) {
      document.removeEventListener('pointerdown', prime, true)
      document.removeEventListener('keydown', prime, true)
    }
  }
  document.addEventListener('pointerdown', prime, true)
  document.addEventListener('keydown', prime, true)
}

// ---------------------------------------------------------------------------
// Playback
/** Lines asked for that had no recording (inspect via window.sproutMissingAudio). */
const missing = new Set<string>()
if (typeof window !== 'undefined') (window as unknown as { sproutMissingAudio: Set<string> }).sproutMissingAudio = missing

let token = 0
let resolveCurrent: (() => void) | null = null

export function setAccent(a: Accent): void {
  accent = a
}

export function setMuted(m: boolean): void {
  muted = m
  if (m) stop()
}

export function isMuted(): boolean {
  return muted
}

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

export function stop(): void {
  token++
  synth()?.cancel()
  if (voiceEl) {
    voiceEl.pause()
  }
  resolveCurrent?.()
  resolveCurrent = null
}

function playUrl(url: string, my: number): Promise<boolean> {
  if (!voiceEl || my !== token) return Promise.resolve(false)
  return new Promise((resolve) => {
    let settled = false
    const done = (ok: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(guard)
      voiceEl.onended = null
      voiceEl.onerror = null
      resolve(ok)
    }
    resolveCurrent = () => done(true)
    voiceEl.onended = () => done(true)
    voiceEl.onerror = () => done(false)
    const guard = setTimeout(() => done(true), 12000)
    voiceEl.src = url
    voiceEl.playbackRate = 1
    voiceEl.play().then(
      () => setBlocked(false),
      (e: unknown) => {
        const name = e instanceof DOMException ? e.name : ''
        if (name === 'NotAllowedError') setBlocked(true)
        // AbortError just means something newer took over: not a failure.
        done(name === 'AbortError')
      },
    )
  })
}

function speakDevice(text: string, rate: number, my: number): Promise<void> {
  const s = synth()
  if (!s || !text || my !== token) return Promise.resolve()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = accent
    const voices = s.getVoices()
    const v = voices.find((x) => x.lang === accent) ?? voices.find((x) => x.lang.startsWith('en'))
    if (v) u.voice = v
    u.rate = rate
    u.pitch = 1.1
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        resolve()
      }
    }
    resolveCurrent = finish
    u.onend = finish
    u.onerror = finish
    setTimeout(finish, 800 + text.length * 110)
    s.speak(u)
  })
}

async function speak(text: string, rate: number, my: number): Promise<void> {
  const key = norm(text)
  if (!key) return
  const whole = clipUrl(voicePack, key)
  if (whole) {
    if ((await playUrl(whole, my)) || my !== token) return
  } else {
    missing.add(key)
  }
  // No recording of the whole line: the device voice reads it naturally if it
  // has one; otherwise stitch it together from single-word recordings.
  if (synth() && synth()!.getVoices().length > 0) return speakDevice(text, rate, my)
  for (const word of key.split(' ')) {
    if (my !== token) return
    const url = clipUrl(voicePack, word)
    if (url) await playUrl(url, my)
  }
}

/** Speak a line. Resolves when it has finished (or straight away when muted). */
export async function say(text: string, opts: { rate?: number; interrupt?: boolean } = {}): Promise<void> {
  if (muted || !text) return
  if (opts.interrupt !== false) stop()
  const my = token
  await Promise.race([loadAudio(), wait(2500)])
  await speak(text, opts.rate ?? 0.9, my)
}

/** Speak several phrases in order. */
export async function sayAll(parts: string[], gapMs = 200): Promise<void> {
  if (muted) return
  stop()
  const my = token
  await Promise.race([loadAudio(), wait(2500)])
  for (const part of parts) {
    if (my !== token) return
    await speak(part, 0.9, my)
    if (gapMs) await wait(gapMs)
  }
}

/** Play one pure phonics sound. */
export async function playSound(soundId: string): Promise<void> {
  const card = SOUND_BY_ID[soundId]
  if (!card || muted) return
  stop()
  const my = token
  await Promise.race([loadAudio(), wait(2500)])
  const url = clipUrl(voicePack, `phoneme:${soundId}`)
  if (url && (await playUrl(url, my))) return
  await speakDevice(card.tts, card.stretchy ? 0.6 : 0.8, my)
}

/** Play a recording by its exact key (e.g. "alien mip"); falls back to `fallback`. */
export async function playKey(key: string, fallback?: () => Promise<void>): Promise<void> {
  if (muted) return
  stop()
  const my = token
  await Promise.race([loadAudio(), wait(2500)])
  const url = clipUrl(voicePack, key)
  if (url && (await playUrl(url, my))) return
  if (fallback && my === token) await fallback()
}

/** Say the sounds in a word one by one ("robot talk"). */
export async function playSegmented(soundIds: string[], gapMs = 350): Promise<void> {
  for (const id of soundIds) {
    await playSound(id)
    await wait(gapMs)
  }
}

export type Sfx =
  | 'pop' | 'tap' | 'correct' | 'sparkle' | 'tryagain' | 'ding' | 'blip' | 'twinkle' | 'fanfare'
  | 'drum' | 'whistle' | 'click' | 'whoosh'

/** Fire-and-forget sound effect. `rate` above 1 raises the pitch (for rising blips). */
export function playSfx(name: Sfx, rate = 1): Promise<void> {
  if (muted || !sfxEls.length) return Promise.resolve()
  const url = clipUrl(sfxPack, `sfx:${name}`)
  if (!url) return Promise.resolve()
  const el = sfxEls[sfxNext++ % sfxEls.length]
  return new Promise((resolve) => {
    el.onended = () => resolve()
    el.onerror = () => resolve()
    setTimeout(resolve, 3000)
    el.src = url
    ;(el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = false
    el.playbackRate = rate
    el.play().catch(() => resolve())
  })
}

export function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
