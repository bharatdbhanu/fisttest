import { useCallback, useEffect, useMemo, useState } from 'react'
import { v4 as uuid } from 'uuid'
import { runAgents } from './lib/agents'
import { loadState, resetState, saveState } from './lib/storage'
import type {
  AgentAction,
  AgentInsight,
  AgentMessage,
  AppState,
  Priority,
  Project,
  Task,
  TaskStatus,
} from './types'
import { Landing } from './components/Landing'
import { Workspace } from './components/Workspace'
import './App.css'

export default function App() {
  const [entered, setEntered] = useState(false)
  const [state, setState] = useState<AppState>(() => loadState())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    saveState(state)
  }, [state])

  const activeProject = useMemo(
    () => state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0] ?? null,
    [state.projects, state.activeProjectId],
  )

  const projectTasks = useMemo(
    () => state.tasks.filter((t) => t.projectId === activeProject?.id),
    [state.tasks, activeProject?.id],
  )

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => updater(prev))
  }, [])

  const selectProject = (id: string) => {
    updateState((s) => ({ ...s, activeProjectId: id }))
  }

  const createProject = (name: string, description: string) => {
    const now = new Date().toISOString()
    const project: Project = {
      id: uuid(),
      name,
      description,
      createdAt: now,
      updatedAt: now,
    }
    updateState((s) => ({
      ...s,
      projects: [...s.projects, project],
      activeProjectId: project.id,
      messages: [
        ...s.messages,
        {
          id: uuid(),
          role: 'agent',
          agentRole: 'orchestrator',
          content: `Project **${name}** is ready. Ask me to plan the first sprint or scan for risks once tasks exist.`,
          timestamp: now,
        },
      ],
    }))
  }

  const addTask = (partial: {
    title: string
    description?: string
    status?: TaskStatus
    priority?: Priority
    assignee?: string
    dueDate?: string
    tags?: string[]
  }) => {
    if (!activeProject) return
    const now = new Date().toISOString()
    const task: Task = {
      id: uuid(),
      projectId: activeProject.id,
      title: partial.title,
      description: partial.description ?? '',
      status: partial.status ?? 'todo',
      priority: partial.priority ?? 'medium',
      assignee: partial.assignee,
      dueDate: partial.dueDate,
      tags: partial.tags ?? [],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    }
    updateState((s) => ({ ...s, tasks: [...s.tasks, task] }))
  }

  const updateTask = (taskId: string, patch: Partial<Task>) => {
    updateState((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
      ),
    }))
  }

  const deleteTask = (taskId: string) => {
    updateState((s) => ({
      ...s,
      tasks: s.tasks.filter((t) => t.id !== taskId),
    }))
  }

  const applyAction = (action: AgentAction) => {
    const now = new Date().toISOString()
    updateState((s) => {
      let tasks = [...s.tasks]
      const p = action.payload

      switch (action.type) {
        case 'create_task': {
          if (!activeProject) break
          tasks.push({
            id: uuid(),
            projectId: activeProject.id,
            title: String(p.title ?? 'New task'),
            description: String(p.description ?? ''),
            status: (p.status as TaskStatus) ?? 'backlog',
            priority: (p.priority as Priority) ?? 'medium',
            tags: (p.tags as string[]) ?? ['agent'],
            blockedBy: [],
            createdAt: now,
            updatedAt: now,
            agentSuggested: true,
          })
          break
        }
        case 'move_task': {
          tasks = tasks.map((t) =>
            t.id === p.taskId
              ? { ...t, status: p.status as TaskStatus, updatedAt: now }
              : t,
          )
          break
        }
        case 'set_priority': {
          tasks = tasks.map((t) =>
            t.id === p.taskId
              ? { ...t, priority: p.priority as Priority, updatedAt: now }
              : t,
          )
          break
        }
        case 'update_task': {
          tasks = tasks.map((t) =>
            t.id === p.taskId ? { ...t, ...(p.patch as Partial<Task>), updatedAt: now } : t,
          )
          break
        }
        case 'add_risk_note': {
          tasks = tasks.map((t) => {
            if (t.id !== p.taskId) return t
            const tag = String(p.tag ?? 'risk')
            const note = String(p.note ?? '')
            return {
              ...t,
              tags: t.tags.includes(tag) ? t.tags : [...t.tags, tag],
              description: note
                ? `${t.description}${t.description ? '\n\n' : ''}[Risk] ${note}`
                : t.description,
              updatedAt: now,
            }
          })
          break
        }
      }

      const messages = s.messages.map((m) => ({
        ...m,
        actions: m.actions?.map((a) =>
          a.id === action.id ? { ...a, applied: true } : a,
        ),
      }))

      return { ...s, tasks, messages }
    })
  }

  const sendAgentPrompt = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || busy) return

    const userMsg: AgentMessage = {
      id: uuid(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    }
    updateState((s) => ({ ...s, messages: [...s.messages, userMsg] }))
    setBusy(true)

    // Simulate thinking latency for agent presence
    await new Promise((r) => setTimeout(r, 600 + Math.random() * 500))

    const result = runAgents(trimmed, projectTasks)
    updateState((s) => ({
      ...s,
      messages: [...s.messages, result.message],
      insights: [...result.insights, ...s.insights].slice(0, 20),
    }))
    setBusy(false)
  }

  const runQuickScan = async () => {
    await sendAgentPrompt('Full scan: plan, prioritize, risk, and status')
  }

  const handleReset = () => {
    setState(resetState())
  }

  if (!entered) {
    return <Landing onEnter={() => setEntered(true)} />
  }

  return (
    <Workspace
      projects={state.projects}
      activeProject={activeProject}
      tasks={projectTasks}
      messages={state.messages}
      insights={state.insights as AgentInsight[]}
      busy={busy}
      onSelectProject={selectProject}
      onCreateProject={createProject}
      onAddTask={addTask}
      onUpdateTask={updateTask}
      onDeleteTask={deleteTask}
      onSendPrompt={sendAgentPrompt}
      onApplyAction={applyAction}
      onQuickScan={runQuickScan}
      onReset={handleReset}
      onBack={() => setEntered(false)}
    />
  )
}
