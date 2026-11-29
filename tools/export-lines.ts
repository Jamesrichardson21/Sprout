// Writes tools/out/lines.json: every line, phoneme and alien word to render,
// plus the recording script for grown-ups who want to use their own voice:
//   public/audio/script.json   (read by the app's "My voice" studio)
//   docs/recording-script.csv  (file name, what to say, kind)
// Run with: npx tsx tools/export-lines.ts
// Then render with: python3 tools/render-audio.py

import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataLines } from '../src/audio/lines'
import { norm } from '../src/audio/norm'
import { SOUNDS } from '../src/data/sounds'
import { ALIEN_WORDS, BLEND_WORDS } from '../src/data/words'
import { PICTURES } from '../src/data/pictures'
import { fileSlug } from '../src/lib/voice'
import { PHONEME_IPA } from './phonemes'

const SRC = join(import.meta.dirname, '..', 'src')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return files(p)
    return /\.tsx?$/.test(f) && !/\.test\./.test(f) && !p.includes('/data/') && !p.includes('/audio/') && !/Parent|GrownUpGate|Focus|Studio|skills|insights|voice\.ts/.test(p) ? [p] : []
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

/** IPA for a made-up word: its sounds run together, stressed on the vowel. */
export function wordIpa(sounds: string[]): string {
  const flat = sounds.map((id) => PHONEME_IPA[id].replace(/ˈ/g, '')).join('')
  const v = flat.search(/[æɪɒɛʌeiaoəuɑɔɜʊ]/)
  return v < 0 ? flat : flat.slice(0, v) + 'ˈ' + flat.slice(v)
}

const out = {
  lines: [...lines.entries()].map(([key, text]) => ({ key, text })),
  phonemes: [
    ...SOUNDS.map((s) => ({ key: `phoneme:${s.id}`, ipa: PHONEME_IPA[s.id], stretchy: s.stretchy && !PHONEME_IPA[s.id].includes('ˈ') })),
    ...ALIEN_WORDS.map((w) => ({ key: `alien ${w.word}`, ipa: wordIpa(w.sounds), stretchy: false })),
  ],
}
mkdirSync(join(import.meta.dirname, 'out'), { recursive: true })
writeFileSync(join(import.meta.dirname, 'out', 'lines.json'), JSON.stringify(out, null, 1))
console.log(`${out.lines.length} lines, ${out.phonemes.length} phonemes and alien words`)

// The recording script, in the order a grown-up would record it.
type Kind = 'sound' | 'picture' | 'word' | 'alien' | 'phrase'
// Words children see as pictures or read: the most useful to record first.
const pictureWords = new Set([...PICTURES.map((x) => x.word), ...BLEND_WORDS.map((w) => w.word), ...SOUNDS.map((s) => s.keyword)].map(norm))
interface ScriptItem { key: string; text: string; kind: Kind; file: string; hint?: string }
function soundTip(g: string, stretchy: boolean): string {
  if (stretchy) {
    const held = g.length === 1 ? g.repeat(3) : /^(.)\1$/.test(g) ? g[0].repeat(3) : `${g}…`
    return ` (you can hold this one: ${held})`
  }
  return /^[aeiou]$/.test(g) ? ' (short and clear)' : ' (short, no “uh” after it)'
}

const script: ScriptItem[] = [
  ...SOUNDS.map((s) => ({
    key: `phoneme:${s.id}`,
    text: s.grapheme,
    kind: 'sound' as Kind,
    file: fileSlug(`phoneme:${s.id}`),
    hint: `the pure sound in “${s.keyword}”${soundTip(s.grapheme, s.stretchy)}`,
  })),
  ...ALIEN_WORDS.map((w) => ({ key: `alien ${w.word}`, text: w.word, kind: 'alien' as Kind, file: fileSlug(`alien ${w.word}`), hint: 'a made-up word, read as it is spelled' })),
  ...out.lines
    .filter((l) => !l.key.includes(' '))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((l) => ({ key: l.key, text: l.text, kind: (pictureWords.has(l.key) ? 'picture' : 'word') as Kind, file: fileSlug(l.key) }))
    .sort((a, b) => Number(b.kind === 'picture') - Number(a.kind === 'picture')),
  ...out.lines.filter((l) => l.key.includes(' ')).map((l) => ({ key: l.key, text: l.text, kind: 'phrase' as Kind, file: fileSlug(l.key) })),
]
// File names must be unique ("it's" and "its" would both be "its").
const taken = new Set<string>()
for (const s of script) {
  let n = 2
  const base = s.file
  while (taken.has(s.file)) s.file = `${base}-${n++}`
  taken.add(s.file)
}
const ROOT = join(import.meta.dirname, '..')
writeFileSync(join(ROOT, 'public', 'audio', 'script.json'), JSON.stringify(script))
const csv = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
writeFileSync(
  join(ROOT, 'docs', 'recording-script.csv'),
  ['file,say,kind,notes', ...script.map((s) => [s.file, s.text, s.kind, s.hint ?? ''].map(csv).join(','))].join('\n') + '\n',
)
console.log(`recording script: ${script.length} clips`)
