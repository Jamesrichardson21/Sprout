// Child profiles, settings and persistence. Everything stays on the device
// (localStorage); nothing is sent anywhere. Reads and writes are wrapped so the
// app still works when storage is unavailable.

import type { Accent } from './speech'
import type { SkillState } from './learner'

export type Age = 3 | 4 | 5

export interface MonsterLook {
  colour: string
  eyes: 1 | 2 | 3
  horns: boolean
  mouth: 'smile' | 'grin' | 'oh'
}

export interface Settings {
  sessionMinutes: number
  dailyLimitMinutes: number
  accent: Accent
  leftHanded: boolean
  reducedMotion: boolean
  sound: boolean
  /** speech recognition: off, on-device only (default), or allow the browser's online service */
  speech?: 'off' | 'device' | 'online'
}

export interface Profile {
  id: string
  name: string
  age: Age
  monster: MonsterLook
  /** 0 = Tune In (listening only), 1 = first sounds, 2 = sound pairs, 3 = word builders */
  phonicsStage: 0 | 1 | 2 | 3
  skills: Record<string, SkillState>
  /** minutes played per local date */
  usage: Record<string, number>
  stickers: number
  sessionsCompleted: number
  settings: Settings
  created: number
  /** answers and right answers per local date (for the progress charts) */
  daily?: Record<string, { answers: number; correct: number }>
  /** how often two sounds were mixed up, keyed "b|d" (sorted) */
  confusions?: Record<string, number>
  /** skills a grown-up asked Today's Path to include */
  focus?: string[]
}

export const MAX_FOCUS = 3

export function confusionKey(a: string, b: string): string {
  return [a, b].sort().join('|')
}

export interface Drawing {
  id: string
  data: string
  created: number
}

export interface AppData {
  version: 1
  profiles: Profile[]
}

export const MAX_PROFILES = 6
export const MAX_DRAWINGS = 12
const KEY = 'sprout:data:v1'
const GALLERY_KEY = (id: string) => `sprout:gallery:${id}`

export const MONSTER_COLOURS = ['#6cc04a', '#4aa3df', '#f28c38', '#b86bd6', '#f2c230', '#e85d75']

export function defaultSettings(age: Age): Settings {
  return {
    sessionMinutes: age === 3 ? 10 : 15,
    dailyLimitMinutes: 30,
    accent: 'en-GB',
    leftHanded: false,
    reducedMotion: false,
    sound: true,
    speech: 'device',
  }
}

export function newProfile(name: string, age: Age, monster: MonsterLook): Profile {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name: name.trim() || 'Friend',
    age,
    monster,
    phonicsStage: age === 3 ? 0 : 1,
    skills: {},
    usage: {},
    stickers: 0,
    sessionsCompleted: 0,
    settings: defaultSettings(age),
    created: Date.now(),
  }
}

/**
 * A ready-made 5-year-old with some sounds learned, so visitors can see the
 * later games (sound deck, Sound Train, letter tracing) straight away.
 */
export function demoProfile(): Profile {
  const p = newProfile('Demo', 5, { colour: '#4aa3df', eyes: 2, horns: true, mouth: 'grin' })
  const now = Date.now()
  const day = 864e5
  const skill = (score: number, mastered: boolean, recent: number[]) => ({
    score,
    attempts: Math.max(6, recent.length),
    correct: Math.round(recent.filter((r) => r > 0).length),
    lastSeen: now - day,
    nextReview: now + day,
    intervalIdx: 1,
    days: mastered ? ['d1', 'd2'] : ['d1'],
    games: mastered ? ['sound-to-letter', 'sound-to-picture'] : ['sound-to-letter'],
    recent,
  })
  const good = [1, 1, 1, 1, 0.5, 1, 1]
  const skills: Profile['skills'] = {}
  for (const id of ['s', 'a', 't', 'p', 'i', 'n']) skills[`sound:${id}`] = skill(0.85, true, good)
  for (const id of ['m', 'o', 'c', 'k']) skills[`sound:${id}`] = skill(0.65, false, [1, 0, 1, 1, 1])
  // A few things the demo child finds tricky, so the Focus areas tab has content.
  skills['sound:d'] = skill(0.35, false, [1, 0, 0, 1, 0, 0.5, 0])
  skills['sound:g'] = skill(0.4, false, [0, 1, 0, 0.5, 1, 0])
  skills['sound:ck'] = skill(0.3, false, [0, 1])
  skills['math:count'] = skill(0.8, true, good)
  skills['math:subitise'] = skill(0.4, false, [1, 0, 0, 1, 0, 0])
  skills['math:compare'] = skill(0.85, true, good)
  skills['trace:letter-a'] = skill(0.45, false, [0.5, 0.5, 1, 0.5, 0.5])
  skills['trace:picture-house'] = skill(0.8, false, [1, 1, 1, 0.5])
  skills['tunein:rhyme'] = skill(0.85, true, good)
  const usage: Profile['usage'] = {}
  const daily: NonNullable<Profile['daily']> = {}
  for (const [ago, minutes, answers, correct] of [[1, 12, 30, 22], [2, 9, 22, 15], [4, 14, 34, 24], [6, 10, 25, 16], [8, 8, 20, 12], [9, 11, 26, 15], [12, 6, 14, 8]]) {
    const date = new Date(now - ago * day)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    usage[key] = minutes
    daily[key] = { answers, correct }
  }
  return { ...p, id: 'demo', skills, usage, daily, confusions: { 'd|g': 3, 'm|n': 2 }, stickers: 6, sessionsCompleted: 5 }
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppData
      if (parsed?.version === 1 && Array.isArray(parsed.profiles)) return parsed
    }
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return { version: 1, profiles: [] }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* storage full or blocked: keep running in memory */
  }
}

export function loadGallery(profileId: string): Drawing[] {
  try {
    const raw = localStorage.getItem(GALLERY_KEY(profileId))
    return raw ? (JSON.parse(raw) as Drawing[]) : []
  } catch {
    return []
  }
}

export function saveDrawing(profileId: string, data: string): Drawing[] {
  const next = [{ id: Math.random().toString(36).slice(2), data, created: Date.now() }, ...loadGallery(profileId)].slice(0, MAX_DRAWINGS)
  try {
    localStorage.setItem(GALLERY_KEY(profileId), JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function deleteGallery(profileId: string): void {
  try {
    localStorage.removeItem(GALLERY_KEY(profileId))
  } catch {
    /* ignore */
  }
}
