// Grown-ups: Focus areas. What is going well, what needs more practice, and
// one-tap ways to help (practise now, add to Today's Path, ideas for home).

import { Pic } from '../components/Pic'
import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { analyse, MIN_EVIDENCE, STRUGGLE_BELOW, type SkillStat } from '../lib/insights'
import { MIX_UP_TIP, skillInfo } from '../lib/skills'
import { MAX_FOCUS, type Profile } from '../lib/profile'
import { SOUND_BY_ID } from '../data/sounds'

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function focusLabel(item: string): string {
  if (item.startsWith('mix:')) {
    const [a, b] = item.slice(4).split('|').map((id) => SOUND_BY_ID[id]?.grapheme ?? id)
    return `Mixing up “${a}” and “${b}”`
  }
  return skillInfo(item)?.label ?? item
}

const pct = (v: number) => `${Math.round(v * 100)}%`

export function FocusAreas({ p, onPractice }: { p: Profile; onPractice: (items: string[]) => void }) {
  const { updateProfile } = useStore()
  const ins = useMemo(() => analyse(p), [p])
  const focus = p.focus ?? []
  const full = focus.length >= MAX_FOCUS

  const toggle = (item: string) =>
    updateProfile(p.id, (x) => {
      const cur = x.focus ?? []
      return { ...x, focus: cur.includes(item) ? cur.filter((f) => f !== item) : [...cur, item].slice(0, MAX_FOCUS) }
    })

  const PathButton = ({ item }: { item: string }) => {
    const on = focus.includes(item)
    return (
      <button className={`btn-secondary ${on ? 'btn-on' : ''}`} onClick={() => toggle(item)} disabled={!on && full} aria-pressed={on}>
        {on ? '✓ In Today’s Path' : '+ Add to Today’s Path'}
      </button>
    )
  }

  const evidence = (st: SkillStat) =>
    st.recentCount >= MIN_EVIDENCE
      ? `${st.recentRight} of the last ${st.recentCount} answers right first time`
      : `Still settling after ${st.attempts} tries`

  const maxMinutes = Math.max(10, ...ins.days.map((d) => d.minutes))
  const { week } = ins
  const change = week.accuracy !== null && week.prevAccuracy !== null ? week.accuracy - week.prevAccuracy : null
  const noData = Object.keys(p.skills).length === 0

  return (
    <div className="progress focus">
      <section className="card">
        <h3>This week</h3>
        <div className="stats">
          <div className="stat">
            <span className="stat-num">{Math.round(week.minutes)}</span>
            <span className="stat-label">minutes played</span>
          </div>
          <div className="stat">
            <span className="stat-num">{week.daysPlayed}</span>
            <span className="stat-label">days with play</span>
          </div>
          <div className="stat">
            <span className="stat-num">{week.answers}</span>
            <span className="stat-label">answers</span>
          </div>
          <div className="stat">
            <span className="stat-num">{week.accuracy === null ? '–' : pct(week.accuracy)}</span>
            <span className="stat-label">
              right first time
              {change !== null && Math.abs(change) >= 0.03 && (
                <span className={change > 0 ? 'up' : 'down'}> {change > 0 ? '▲' : '▼'} {pct(Math.abs(change))} on last week</span>
              )}
            </span>
          </div>
        </div>
        <div className="activity" role="img" aria-label="Minutes played each day for the last 14 days">
          {ins.days.map((d) => {
            const day = new Date(`${d.date}T12:00:00`)
            return (
              <div key={d.date} className="act-col" title={`${d.date}: ${Math.round(d.minutes)} min, ${d.answers} answers${d.answers ? `, ${pct(d.correct / d.answers)} right` : ''}`}>
                <div className="act-bar-wrap">
                  <div className="act-bar" style={{ height: `${(d.minutes / maxMinutes) * 100}%` }} />
                </div>
                <span className="act-day">{WEEKDAY[day.getDay()].charAt(0)}</span>
              </div>
            )
          })}
        </div>
        <p className="small left">Minutes played each day, last 14 days. Short, regular sessions work best at this age.</p>
      </section>

      {focus.length > 0 && (
        <section className="card">
          <h3>In Today’s Path</h3>
          <p>Each day Today’s Path adds one practice game for these, taking turns.</p>
          <ul className="focus-list">
            {focus.map((f) => (
              <li key={f}>
                {focusLabel(f)}
                <button className="link-btn" onClick={() => toggle(f)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h3>Areas to work on</h3>
          {ins.needsWork.length > 1 && (
            <button className="btn-primary" onClick={() => onPractice(ins.needsWork.slice(0, 3).map((s) => s.id))}>
              ▶ Practise the top {Math.min(3, ins.needsWork.length)} now
            </button>
          )}
        </div>
        {ins.needsWork.length === 0 ? (
          <p className="empty-adult">
            {noData
              ? `Nothing to show yet. Once ${p.name} has played a few games, anything they find tricky will appear here with ideas to help.`
              : `Nothing stands out at the moment. ${p.name} is getting most answers right. Areas will appear here if something gets tricky.`}
          </p>
        ) : (
          <div className="needs">
            {ins.needsWork.map((st) => (
              <article key={st.id} className="need">
                <div className="need-top">
                  <span className="area-tag">{st.info.area}</span>
                  <span className="meter" aria-label={`${pct(st.recentAccuracy)} right recently`}>
                    <span style={{ width: pct(st.recentAccuracy) }} />
                  </span>
                </div>
                <h4>{st.info.label}</h4>
                <p className="small left">{evidence(st)}</p>
                <p className="tip">
                  <strong>At home:</strong> {st.info.tip}
                </p>
                <div className="row-btns left">
                  <button className="btn-primary" onClick={() => onPractice([st.id])}>
                    ▶ Practise now
                  </button>
                  <PathButton item={st.id} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {ins.mixUps.length > 0 && (
        <section className="card">
          <h3>Sounds that get mixed up</h3>
          <p>{MIX_UP_TIP}</p>
          <div className="needs">
            {ins.mixUps.map((m) => (
              <article key={m.key} className="need">
                <div className="mix-pair">
                  <span className="tracker-card">{SOUND_BY_ID[m.a].grapheme}</span>
                  <span aria-hidden="true">↔</span>
                  <span className="tracker-card">{SOUND_BY_ID[m.b].grapheme}</span>
                </div>
                <p className="small left">Mixed up {m.count} times</p>
                <div className="row-btns left">
                  <button className="btn-primary" onClick={() => onPractice([`mix:${m.key}`])}>
                    ▶ Practise this pair
                  </button>
                  <PathButton item={`mix:${m.key}`} />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <h3>Going well</h3>
        {ins.strengths.length === 0 ? (
          <p className="empty-adult">Skills {p.name} has got the hang of will show here.</p>
        ) : (
          <div className="chips">
            {ins.strengths.map((st) => (
              <span key={st.id} className={`strength ${st.state === 'mastered' ? 'strength-top' : ''}`}>
                <Pic e={st.state === 'mastered' ? '🌻' : '🌷'} /> {st.info.label}
              </span>
            ))}
          </div>
        )}
      </section>

      <p className="small left">
        How we decide: a skill appears under “Areas to work on” when fewer than {Math.round(STRUGGLE_BELOW * 10)} in 10 of its recent answers were right first time (after at least {MIN_EVIDENCE} tries), or when it hasn’t settled after 12 tries. Games already give extra practice on weaker skills automatically.
      </p>
    </div>
  )
}
