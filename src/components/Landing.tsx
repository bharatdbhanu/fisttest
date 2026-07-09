import { useEffect, useState } from 'react'

interface LandingProps {
  onEnter: () => void
}

export function Landing({ onEnter }: LandingProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div className={`landing ${visible ? 'landing--in' : ''}`}>
      <div className="landing__atmosphere" aria-hidden="true" />
      <div className="landing__grid" aria-hidden="true" />

      <header className="landing__top">
        <div className="brand-mark">
          <span className="brand-mark__glyph" aria-hidden="true">
            M
          </span>
          <span className="brand-mark__name">Maestro</span>
        </div>
      </header>

      <main className="landing__hero">
        <p className="landing__eyebrow">Agentic project management</p>
        <h1 className="landing__brand">Maestro</h1>
        <p className="landing__lede">
          Multi-agent AI that plans sprints, rebalances priorities, and watches risk —
          while you steer the board.
        </p>
        <div className="landing__cta">
          <button type="button" className="btn btn--primary" onClick={onEnter}>
            Open workspace
          </button>
          <a className="btn btn--ghost" href="#how">
            How agents work
          </a>
        </div>
      </main>

      <section id="how" className="landing__how">
        <h2>Four specialists. One orchestrator.</h2>
        <p>
          Ask in plain language. Maestro routes to Planner, Prioritizer, Risk, and Status —
          then proposes board actions you approve.
        </p>
        <ul className="landing__agents">
          <li>
            <strong>Planner</strong>
            <span>Turns goals into tasks and sprint pulls</span>
          </li>
          <li>
            <strong>Prioritizer</strong>
            <span>Raises urgency from deadlines and WIP</span>
          </li>
          <li>
            <strong>Risk</strong>
            <span>Flags overdue, blocked, and overload</span>
          </li>
          <li>
            <strong>Status</strong>
            <span>Reports delivery pulse across columns</span>
          </li>
        </ul>
      </section>
    </div>
  )
}
