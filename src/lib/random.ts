export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

export function sample<T>(items: readonly T[], n: number): T[] {
  return shuffle(items).slice(0, n)
}

export function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

export const PRAISE = [
  'Brilliant listening!',
  'You worked that out!',
  'Super job!',
  'You kept trying. Well done!',
  'Great thinking!',
  'Yes! Fantastic!',
  'Wow, you did it!',
]

/** Quick praise, said now and then after a right answer (see cheer.ts). */
export const SHORT_PRAISE = ['Yes!', 'Great!', 'Well done!', 'Brilliant!', 'Super!', 'You got it!']

export const TRY_AGAIN = ["Let's listen again.", 'Nearly! Have another go.', "Let's look again together."]
