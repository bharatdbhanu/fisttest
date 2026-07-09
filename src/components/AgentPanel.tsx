import { useEffect, useRef, useState } from 'react'
import type { AgentAction, AgentMessage } from '../types'
import { AGENT_META } from '../lib/agents'

interface AgentPanelProps {
  messages: AgentMessage[]
  busy: boolean
  onSend: (text: string) => void
  onApply: (action: AgentAction) => void
}

const SUGGESTIONS = [
  'Plan a sprint for launch',
  'Rebalance priorities',
  'Scan for risks',
  'Status report',
]

function renderContent(content: string) {
  // Lightweight bold markers
  const parts = content.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}

export function AgentPanel({ messages, busy, onSend, onApply }: AgentPanelProps) {
  const [input, setInput] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || busy) return
    onSend(input)
    setInput('')
  }

  return (
    <div className="agent-panel">
      <header className="agent-panel__head">
        <h2>Agent console</h2>
        <p>Talk to Maestro — actions appear for your approval</p>
      </header>

      <div className="agent-panel__suggestions">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" disabled={busy} onClick={() => onSend(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="agent-panel__thread" aria-live="polite">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`bubble bubble--${m.role} ${m.agentRole ? `bubble--${m.agentRole}` : ''}`}
          >
            {m.role === 'agent' && m.agentRole && (
              <span className="bubble__role">
                {AGENT_META[m.agentRole]?.label ?? m.agentRole}
              </span>
            )}
            <p>{renderContent(m.content)}</p>
            {m.actions && m.actions.length > 0 && (
              <ul className="action-list">
                {m.actions.map((a) => (
                  <li key={a.id}>
                    <span>{a.label}</span>
                    <button
                      type="button"
                      className="btn btn--sm btn--secondary"
                      disabled={a.applied}
                      onClick={() => onApply(a)}
                    >
                      {a.applied ? 'Applied' : 'Apply'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {busy && (
          <div className="bubble bubble--agent bubble--thinking">
            <span className="thinking-dots" aria-label="Agents thinking">
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form className="agent-panel__composer" onSubmit={submit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Maestro to plan, prioritize, or scan risks…"
          aria-label="Message Maestro"
          disabled={busy}
        />
        <button type="submit" className="btn btn--primary" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  )
}
