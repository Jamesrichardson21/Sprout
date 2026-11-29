import { useEffect, useState } from 'react'
import { onAudioBlocked, unlockAudio, playSfx } from '../lib/speech'

/** Shown only if the browser refused to play audio: one tap turns sound on. */
export function SoundBanner() {
  const [blocked, setBlocked] = useState(false)
  useEffect(() => onAudioBlocked(setBlocked), [])
  if (!blocked) return null
  return (
    <button
      className="sound-banner"
      onClick={() => {
        unlockAudio()
        void playSfx('pop')
      }}
    >
      🔊 Tap here to turn on sound
    </button>
  )
}
