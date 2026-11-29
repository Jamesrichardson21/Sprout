import { useEffect, useState } from 'react'
import { StoreProvider, useStore } from './lib/store'
import { CreateProfile, ProfilePicker } from './screens/Profiles'
import { BreakTime, Home, WellDone, WorldScreen } from './screens/Home'
import { Session, buildPractice } from './screens/Session'
import { ParentArea } from './screens/Parent'
import { GAME_BY_ID, type WorldId } from './games/registry'
import { stop } from './lib/speech'
import { SoundBanner } from './components/SoundBanner'

type Screen =
  | { name: 'profiles' }
  | { name: 'create'; back: Screen }
  | { name: 'home' }
  | { name: 'world'; world: WorldId }
  | { name: 'game'; gameId: string; world: WorldId; run: number }
  | { name: 'done'; gameId: string; world: WorldId }
  | { name: 'session' }
  | { name: 'parent' }
  | { name: 'practice'; items: string[]; run: number }

const PLAYING = new Set(['game', 'session', 'world', 'done', 'practice'])

function Shell() {
  const { profile, addMinutes, minutesToday, selectProfile, data } = useStore()
  const [screen, setScreen] = useState<Screen>({ name: 'profiles' })

  // Count play time in 30-second steps while a child is actively playing.
  useEffect(() => {
    const t = setInterval(() => {
      if (profile && PLAYING.has(screen.name) && document.visibilityState === 'visible') addMinutes(0.5)
    }, 30_000)
    return () => clearInterval(t)
  }, [profile, screen.name, addMinutes])

  const go = (s: Screen) => {
    stop()
    setScreen(s)
  }

  if (!profile && !['profiles', 'create'].includes(screen.name)) return <ProfilePicker onPicked={() => go({ name: 'home' })} onCreate={() => go({ name: 'create', back: { name: 'profiles' } })} />

  const overLimit = profile && minutesToday() >= profile.settings.dailyLimitMinutes

  switch (screen.name) {
    case 'profiles':
      return <ProfilePicker onPicked={() => go({ name: 'home' })} onCreate={() => go({ name: 'create', back: { name: 'profiles' } })} />
    case 'create':
      return <CreateProfile onDone={() => go({ name: 'home' })} onCancel={() => go(screen.back)} />
    case 'parent':
      return (
        <ParentArea
          onExit={() => go(profile ? { name: 'home' } : { name: 'profiles' })}
          onAddChild={() => go({ name: 'create', back: { name: 'parent' } })}
          onPractice={(childId, items) => {
            selectProfile(childId)
            go({ name: 'practice', items, run: Date.now() })
          }}
        />
      )
    default:
      break
  }

  if (overLimit) return <BreakTime onParent={() => go({ name: 'parent' })} />

  switch (screen.name) {
    case 'home':
      return (
        <Home
          onWorld={(world) => go({ name: 'world', world })}
          onSession={() => go({ name: 'session' })}
          onParent={() => go({ name: 'parent' })}
          onSwitch={() => go({ name: 'profiles' })}
        />
      )
    case 'world':
      return <WorldScreen world={screen.world} onBack={() => go({ name: 'home' })} onGame={(gameId) => go({ name: 'game', gameId, world: screen.world, run: Date.now() })} />
    case 'game': {
      const G = GAME_BY_ID[screen.gameId]
      return <G.component key={screen.run} onDone={() => go({ name: 'done', gameId: screen.gameId, world: screen.world })} onExit={() => go({ name: 'world', world: screen.world })} />
    }
    case 'done':
      return <WellDone onAgain={() => go({ name: 'game', gameId: screen.gameId, world: screen.world, run: Date.now() })} onHome={() => go({ name: 'world', world: screen.world })} />
    case 'session':
      return <Session onExit={() => go({ name: 'home' })} />
    case 'practice': {
      const child = data.profiles.find((x) => x.id === profile?.id)
      return child ? <Session key={screen.run} plan={buildPractice(child, screen.items)} onExit={() => go({ name: 'home' })} /> : null
    }
  }
}

export default function App() {
  return (
    <StoreProvider>
      <SoundBanner />
      <Shell />
    </StoreProvider>
  )
}
