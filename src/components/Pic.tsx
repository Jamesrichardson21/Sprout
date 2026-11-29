// Pictures.
//
// Content pictures (animals, food, things) are cartoon drawings from
// OpenClipart (public domain), packed into public/pics/clipart.webp by
// tools/build-clipart.py. The app's data still uses an emoji character as each
// picture's id, but the emoji itself is never shown for these.
//
// Interface icons (buttons, menus) fall back to small Fluent illustrations
// bundled in src/assets/pics.json.

import { useSyncExternalStore } from 'react'
import icons from '../assets/pics.json'

const ICONS = icons as Record<string, string>
const iconUrls = new Map<string, string>()
const clipUrls = new Map<string, string>()
let clipKeys = new Set<string>()
let version = 0
let settled = false
const listeners = new Set<() => void>()

const key = (e: string) => e.replace(/️/g, '')

let loading: Promise<void> | null = null
/** Fetch the picture pack once; components re-render when it arrives. */
export function loadPictures(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      try {
        const [idx, bin] = await Promise.all([fetch('./pics/clipart.json'), fetch('./pics/clipart.webp')])
        if (!idx.ok || !bin.ok || typeof URL.createObjectURL !== 'function') return
        const index = (await idx.json()) as Record<string, [number, number]>
        const data = await bin.arrayBuffer()
        for (const [k, [off, len]] of Object.entries(index)) {
          clipUrls.set(k, URL.createObjectURL(new Blob([data.slice(off, off + len)], { type: 'image/webp' })))
        }
        clipKeys = new Set(Object.keys(index))
        version++
        listeners.forEach((l) => l())
      } catch {
        /* offline and not cached: icons still work */
      } finally {
        settled = true
        version++
        listeners.forEach((l) => l())
      }
    })()
  }
  return loading
}

/** Is there a cartoon drawing for this picture id? (Known once the pack has loaded.) */
export function hasClipart(e: string): boolean {
  return clipKeys.has(key(e))
}

function iconUrl(e: string): string | undefined {
  const k = key(e)
  const cached = iconUrls.get(k)
  if (cached) return cached
  const svg = ICONS[k]
  if (!svg) return undefined
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  iconUrls.set(k, url)
  return url
}

/** URL of the best picture for an id: cartoon drawing if there is one, else the icon. */
export function picUrl(e: string): string | undefined {
  return clipUrls.get(key(e)) ?? iconUrl(e)
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function Pic({ e, label, className }: { e: string; label?: string; className?: string }) {
  useSyncExternalStore(subscribe, () => version)
  // Until the pack has arrived, show a blank space rather than a stand-in icon.
  const url = settled || !loading ? picUrl(e) : undefined
  if (!url) return <span className={`pic-img pic-empty ${className ?? ''}`} role={label ? 'img' : undefined} aria-label={label} />
  return <img className={`pic-img ${clipUrls.has(key(e)) ? 'pic-art' : ''} ${className ?? ''}`} src={url} alt={label ?? ''} draggable={false} />
}
