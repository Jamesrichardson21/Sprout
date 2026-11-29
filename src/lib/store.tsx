import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadData, saveData, deleteGallery, confusionKey, type AppData, type Profile } from './profile'
import { SOUND_BY_ID } from '../data/sounds'
import { recordAnswer, localDate } from './learner'
import { currentSet, readyForStage1 } from './curriculum'
import { setAccent, setMuted } from './speech'

interface Store {
  data: AppData
  profile: Profile | null
  selectProfile: (id: string | null) => void
  addProfile: (p: Profile) => void
  updateProfile: (id: string, fn: (p: Profile) => Profile) => void
  deleteProfile: (id: string) => void
  /** Log one answer for the active child. */
  record: (skill: string, correct: boolean, hinted: boolean, game: string, mixUp?: { answer: string; chosen: string }) => void
  addMinutes: (minutes: number) => void
  minutesToday: () => number
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData())
  const [activeId, setActiveId] = useState<string | null>(null)

  useEffect(() => saveData(data), [data])

  const profile = data.profiles.find((p) => p.id === activeId) ?? null

  useEffect(() => {
    if (profile) {
      setAccent(profile.settings.accent)
      setMuted(!profile.settings.sound)
      document.documentElement.dataset.reducedMotion = String(profile.settings.reducedMotion)
    }
  }, [profile])

  const updateProfile = useCallback((id: string, fn: (p: Profile) => Profile) => {
    setData((d) => ({ ...d, profiles: d.profiles.map((p) => (p.id === id ? fn(p) : p)) }))
  }, [])

  const record = useCallback(
    (skill: string, correct: boolean, hinted: boolean, game: string, mixUp?: { answer: string; chosen: string }) => {
      if (!activeId) return
      updateProfile(activeId, (p) => {
        const now = Date.now()
        const skills = { ...p.skills, [skill]: recordAnswer(p.skills[skill], { correct, hinted, game, now }) }
        const day = localDate(now)
        const today = p.daily?.[day] ?? { answers: 0, correct: 0 }
        const daily = { ...p.daily, [day]: { answers: today.answers + 1, correct: today.correct + (correct ? 1 : 0) } }
        let confusions = p.confusions
        // Two different sounds mixed up (e.g. picked b when the answer was d).
        if (!correct && mixUp && mixUp.answer !== mixUp.chosen && SOUND_BY_ID[mixUp.answer] && SOUND_BY_ID[mixUp.chosen]) {
          const key = confusionKey(mixUp.answer, mixUp.chosen)
          confusions = { ...confusions, [key]: (confusions?.[key] ?? 0) + 1 }
        }
        let next: Profile = { ...p, skills, daily, confusions }
        if (next.phonicsStage === 0 && readyForStage1(next)) next = { ...next, phonicsStage: 1 }
        if (next.phonicsStage === 1 && currentSet(next) > 5) next = { ...next, phonicsStage: 2 }
        return next
      })
    },
    [activeId, updateProfile],
  )

  const addMinutes = useCallback(
    (minutes: number) => {
      if (!activeId) return
      const today = localDate(Date.now())
      updateProfile(activeId, (p) => ({ ...p, usage: { ...p.usage, [today]: (p.usage[today] ?? 0) + minutes } }))
    },
    [activeId, updateProfile],
  )

  const store = useMemo<Store>(
    () => ({
      data,
      profile,
      selectProfile: setActiveId,
      addProfile: (p) => setData((d) => ({ ...d, profiles: [...d.profiles, p] })),
      updateProfile,
      deleteProfile: (id) => {
        deleteGallery(id)
        setData((d) => ({ ...d, profiles: d.profiles.filter((p) => p.id !== id) }))
        setActiveId((cur) => (cur === id ? null : cur))
      },
      record,
      addMinutes,
      minutesToday: () => (profile ? profile.usage[localDate(Date.now())] ?? 0 : 0),
    }),
    [data, profile, updateProfile, record, addMinutes],
  )

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

/** The active child's profile; games only render when one is selected. */
export function useChild(): Profile {
  const { profile } = useStore()
  if (!profile) throw new Error('No active child')
  return profile
}
