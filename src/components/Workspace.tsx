import { useMemo, useState } from 'react'
import type {
  AgentAction,
  AgentInsight,
  AgentMessage,
  Priority,
  Project,
  Task,
  TaskStatus,
} from '../types'
import { AGENT_META } from '../lib/agents'
import { AgentPanel } from './AgentPanel'
import { Board } from './Board'
import { InsightRail } from './InsightRail'
import { ProjectSidebar } from './ProjectSidebar'

interface WorkspaceProps {
  projects: Project[]
  activeProject: Project | null
  tasks: Task[]
  messages: AgentMessage[]
  insights: AgentInsight[]
  busy: boolean
  onSelectProject: (id: string) => void
  onCreateProject: (name: string, description: string) => void
  onAddTask: (partial: {
    title: string
    description?: string
    status?: TaskStatus
    priority?: Priority
    assignee?: string
    dueDate?: string
    tags?: string[]
  }) => void
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void
  onDeleteTask: (taskId: string) => void
  onSendPrompt: (text: string) => void
  onApplyAction: (action: AgentAction) => void
  onQuickScan: () => void
  onReset: () => void
  onBack: () => void
}

export function Workspace({
  projects,
  activeProject,
  tasks,
  messages,
  insights,
  busy,
  onSelectProject,
  onCreateProject,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onSendPrompt,
  onApplyAction,
  onQuickScan,
  onReset,
  onBack,
}: WorkspaceProps) {
  const [showNewTask, setShowNewTask] = useState(false)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')

  const stats = useMemo(() => {
    const open = tasks.filter((t) => t.status !== 'done').length
    const critical = tasks.filter((t) => t.priority === 'critical' && t.status !== 'done').length
    const done = tasks.filter((t) => t.status === 'done').length
    return { open, critical, done, total: tasks.length }
  }, [tasks])

  const submitTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAddTask({ title: title.trim(), priority, status: 'todo' })
    setTitle('')
    setPriority('medium')
    setShowNewTask(false)
  }

  return (
    <div className="workspace">
      <aside className="workspace__side">
        <button type="button" className="brand-lockup" onClick={onBack}>
          <span className="brand-mark__glyph" aria-hidden="true">
            M
          </span>
          <span>
            <span className="brand-lockup__name">Maestro</span>
            <span className="brand-lockup__sub">Agentic PM</span>
          </span>
        </button>

        <ProjectSidebar
          projects={projects}
          activeId={activeProject?.id ?? null}
          onSelect={onSelectProject}
          onCreate={onCreateProject}
        />

        <div className="side-agents">
          <p className="side-agents__label">Agent crew</p>
          {(Object.keys(AGENT_META) as (keyof typeof AGENT_META)[]).map((role) => (
            <div key={role} className="side-agent">
              <span
                className="side-agent__dot"
                style={{ background: AGENT_META[role].accent }}
              />
              <div>
                <strong>{AGENT_META[role].label}</strong>
                <span>{AGENT_META[role].blurb}</span>
              </div>
            </div>
          ))}
        </div>
      </aside>

      <div className="workspace__main">
        <header className="workspace__header">
          <div>
            <p className="eyebrow">Active project</p>
            <h1>{activeProject?.name ?? 'No project'}</h1>
            <p className="muted">{activeProject?.description}</p>
          </div>
          <div className="header-actions">
            <div className="stat-pills" aria-label="Project stats">
              <span>
                {stats.open} open
              </span>
              <span>
                {stats.critical} critical
              </span>
              <span>
                {stats.done}/{stats.total} done
              </span>
            </div>
            <button type="button" className="btn btn--secondary" onClick={onQuickScan} disabled={busy}>
              {busy ? 'Agents working…' : 'Run agent scan'}
            </button>
            <button type="button" className="btn btn--primary" onClick={() => setShowNewTask(true)}>
              New task
            </button>
          </div>
        </header>

        {showNewTask && (
          <form className="new-task" onSubmit={submitTask}>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
              aria-label="Task title"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              aria-label="Priority"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <button type="submit" className="btn btn--primary">
              Add
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setShowNewTask(false)}>
              Cancel
            </button>
          </form>
        )}

        <Board
          tasks={tasks}
          onUpdateTask={onUpdateTask}
          onDeleteTask={onDeleteTask}
        />
      </div>

      <aside className="workspace__right">
        <InsightRail insights={insights} />
        <AgentPanel
          messages={messages}
          busy={busy}
          onSend={onSendPrompt}
          onApply={onApplyAction}
        />
        <button type="button" className="reset-link" onClick={onReset}>
          Reset demo data
        </button>
      </aside>
    </div>
  )
}
