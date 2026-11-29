// Quick, varied feedback for a right answer. Most of the time it's just a
// happy sound and a burst of stars, so the next question comes straight away.
// Now and then (and always after the child needed help) something is said,
// which keeps spoken praise special.

import { pick, SHORT_PRAISE } from './random'
import { playSfx, say, wait, type Sfx } from './speech'

const SUCCESS: Sfx[] = ['correct', 'sparkle', 'twinkle', 'ding']

let since = 0
let gap = 3

/**
 * Should this success be spoken? Always after a miss (the child was helped,
 * so hearing the answer matters); otherwise about one time in three or four.
 */
export function timeToTalk(helped = false): boolean {
  since++
  if (!helped && since < gap) return false
  since = 0
  gap = 3 + Math.floor(Math.random() * 2)
  return true
}

/** Play one of the success sounds (doesn't wait for it to finish). */
export function successSound(): void {
  void playSfx(pick(SUCCESS))
}

/** Pause long enough to see the stars, then move on. */
export const SEE_IT_MS = 650

/**
 * A right answer: a success sound, plus `words` (or a short "Yes!"-style
 * praise) only when it's time to talk.
 */
export async function cheer(opts: { helped?: boolean; words?: () => Promise<void> } = {}): Promise<void> {
  successSound()
  if (timeToTalk(opts.helped)) {
    await wait(180)
    await (opts.words ? opts.words() : say(pick(SHORT_PRAISE)))
    await wait(150)
  } else {
    await wait(SEE_IT_MS)
  }
}
