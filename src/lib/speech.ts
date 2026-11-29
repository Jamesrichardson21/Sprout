// Spoken instructions and phoneme audio.
// Every instruction is spoken so children who can't read can play alone.
// Recorded phoneme audio (public/audio/sounds/<id>.mp3) is used when listed in
// RECORDED_SOUNDS; otherwise we fall back to the device's speech synthesiser.

import { SOUND_BY_ID } from '../data/sounds'

export type Accent = 'en-GB' | 'en-US'

/** Add a sound id here once its pure-sound recording is in public/audio/sounds. */
export const RECORDED_SOUNDS = new Set<string>()

let accent: Accent = 'en-GB'
let muted = false

export function setAccent(a: Accent): void {
  accent = a
}

export function setMuted(m: boolean): void {
  muted = m
  if (m) stop()
}

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const s = synth()
  if (!s) return undefined
  const voices = s.getVoices()
  return (
    voices.find((v) => v.lang === accent && /female|samantha|serena|kate|karen|google/i.test(v.name)) ??
    voices.find((v) => v.lang === accent) ??
    voices.find((v) => v.lang.startsWith('en'))
  )
}

export function stop(): void {
  synth()?.cancel()
}

/** Speak text. Resolves when finished (or immediately if speech is unavailable). */
export function say(text: string, opts: { rate?: number; interrupt?: boolean } = {}): Promise<void> {
  const s = synth()
  if (!s || muted || !text) return Promise.resolve()
  if (opts.interrupt !== false) s.cancel()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = accent
    const v = pickVoice()
    if (v) u.voice = v
    u.rate = opts.rate ?? 0.9
    u.pitch = 1.1
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        resolve()
      }
    }
    u.onend = finish
    u.onerror = finish
    // Safety net: some browsers never fire onend.
    setTimeout(finish, 600 + text.length * 120)
    s.speak(u)
  })
}

/** Speak several phrases in order. */
export async function sayAll(parts: string[], gapMs = 250): Promise<void> {
  for (let i = 0; i < parts.length; i++) {
    await say(parts[i], { interrupt: i === 0 })
    if (gapMs) await wait(gapMs)
  }
}

/** Play one phoneme: the recording if we have it, else a best-effort spoken version. */
export function playSound(soundId: string): Promise<void> {
  const card = SOUND_BY_ID[soundId]
  if (!card || muted) return Promise.resolve()
  if (RECORDED_SOUNDS.has(soundId) && typeof Audio !== 'undefined') {
    stop()
    return new Promise((resolve) => {
      const audio = new Audio(`./audio/sounds/${soundId}.mp3`)
      audio.onended = () => resolve()
      audio.onerror = () => resolve()
      void audio.play().catch(() => resolve())
    })
  }
  return say(card.tts, { rate: card.stretchy ? 0.6 : 0.8 })
}

/** Say the sounds in a word one by one ("robot talk"). */
export async function playSegmented(soundIds: string[], gapMs = 350): Promise<void> {
  for (const id of soundIds) {
    await playSound(id)
    await wait(gapMs)
  }
}

export function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

// Voices load asynchronously in some browsers.
synth()?.addEventListener?.('voiceschanged', () => undefined)
