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
