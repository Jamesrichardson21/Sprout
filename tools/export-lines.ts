// Writes tools/out/lines.json: every line, phoneme and sound effect to record.
// Run with: npx tsx tools/export-lines.ts
// Then render with: python3 tools/render-audio.py

import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataLines } from '../src/audio/lines'
import { norm } from '../src/audio/norm'
import { SOUNDS } from '../src/data/sounds'
import { PHONEME_IPA } from './phonemes'

const SRC = join(import.meta.dirname, '..', 'src')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return files(p)
    return /\.tsx?$/.test(f) && !/\.test\./.test(f) && !p.includes('/data/') && !p.includes('/audio/') && !/Parent|GrownUpGate|Focus|skills|insights/.test(p) ? [p] : []
  })
}

/** Sentence-like string literals in the code (start with a capital letter, no ${}). */
function codeLines(): string[] {
  const out: string[] = []
  const re = /(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g
  for (const f of files(SRC)) {
    const src = readFileSync(f, 'utf8')
    for (const m of src.matchAll(re)) {
      const s = m[2].replace(/\\'/g, "'")
      if (s.includes('${') || s.length < 2 || s.length > 160) continue
      if (!/^[A-Z]/.test(s) || /^[A-Z][a-zA-Z]+$/.test(s) && s.length < 3) continue
      if (/[<>{}=;/\\]|^[A-Z_]+$/.test(s)) continue
      out.push(s)
    }
  }
  return out
}

const lines = new Map<string, string>()
const addLine = (text: string) => {
  const key = norm(text)
  if (key && !lines.has(key)) lines.set(key, text.trim())
}
for (const t of [...dataLines(), ...codeLines()]) addLine(t)
// Every single word on its own, so unexpected sentences can still be spoken.
// (skip vowel-less letter strings like "sss" or "shh", which a voice spells out)
for (const key of [...lines.keys()]) for (const w of key.split(' ')) if (/[aeiouy]/.test(w)) addLine(w)

for (const s of SOUNDS) if (!PHONEME_IPA[s.id]) throw new Error(`No IPA for sound ${s.id}`)

const out = {
  lines: [...lines.entries()].map(([key, text]) => ({ key, text })),
  phonemes: SOUNDS.map((s) => ({ key: `phoneme:${s.id}`, ipa: PHONEME_IPA[s.id], stretchy: s.stretchy && !PHONEME_IPA[s.id].includes('ˈ') })),
}
mkdirSync(join(import.meta.dirname, 'out'), { recursive: true })
writeFileSync(join(import.meta.dirname, 'out', 'lines.json'), JSON.stringify(out, null, 1))
console.log(`${out.lines.length} lines, ${out.phonemes.length} phonemes`)
