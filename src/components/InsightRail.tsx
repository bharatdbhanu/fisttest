import type { AgentInsight } from '../types'
import { AGENT_META } from '../lib/agents'

interface InsightRailProps {
  insights: AgentInsight[]
}

export function InsightRail({ insights }: InsightRailProps) {
  const latest = insights.slice(0, 4)

  return (
    <div className="insights">
      <header className="insights__head">
        <h2>Insight rail</h2>
        <p>Latest agent findings</p>
      </header>
      {latest.length === 0 ? (
        <p className="insights__empty">Run an agent scan to populate insights.</p>
      ) : (
        <ul className="insights__list">
          {latest.map((ins) => (
            <li key={ins.id} className={`insight insight--${ins.severity}`}>
              <span
                className="insight__agent"
                style={{ color: AGENT_META[ins.agentRole]?.accent }}
              >
                {AGENT_META[ins.agentRole]?.label}
              </span>
              <strong>{ins.title}</strong>
              <p>{ins.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
