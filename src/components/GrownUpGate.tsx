import { useMemo, useState } from 'react'
import { sample, randInt } from '../lib/random'

const WORDS: Record<number, string> = {
  11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen',
  16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen',
}

/** Written-word number check a pre-reader can't pass. Nothing is spoken aloud. */
export function GrownUpGate({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [seed, setSeed] = useState(0)
  const { target, choices } = useMemo(() => {
    const target = randInt(11, 19)
    const others = sample(Object.keys(WORDS).map(Number).filter((n) => n !== target), 3)
    return { target, choices: sample([target, ...others], 4) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed])

  return (
    <div className="gate-backdrop" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate">
        <h2 id="gate-title">For grown-ups</h2>
        <p>
          Tap the number <strong>{WORDS[target]}</strong>
        </p>
        <div className="gate-choices">
          {choices.map((n) => (
            <button key={n} className="gate-choice" onClick={() => (n === target ? onPass() : setSeed((s) => s + 1))}>
              {n}
            </button>
          ))}
        </div>
        <button className="link-btn" onClick={onCancel}>
          Back
        </button>
      </div>
    </div>
  )
}
