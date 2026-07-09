import { v4 as uuid } from 'uuid'
import type { AppState, Project, Task } from '../types'

const STORAGE_KEY = 'maestro-pm-state-v1'

function daysFromNow(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

export function createSeedState(): AppState {
  const projectId = uuid()
  const now = new Date().toISOString()

  const project: Project = {
    id: projectId,
    name: 'Product Launch Q3',
    description:
      'Ship the public beta of Maestro with agent workflows, board sync, and risk radar.',
    createdAt: now,
    updatedAt: now,
  }

  const tasks: Task[] = [
    {
      id: uuid(),
      projectId,
      title: 'Define agent capability matrix',
      description: 'Map planner, prioritizer, risk, and status agents to product surfaces.',
      status: 'done',
      priority: 'high',
      assignee: 'Avery',
      dueDate: daysFromNow(-5),
      tags: ['agents', 'spec'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'Build Kanban board with drag states',
      description: 'Columns for backlog → done with priority chips and agent badges.',
      status: 'in_progress',
      priority: 'critical',
      assignee: 'Jordan',
      dueDate: daysFromNow(2),
      tags: ['ui', 'board'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'Wire local agent orchestrator',
      description: 'Rule-based multi-agent loop that proposes task plans and risk notes.',
      status: 'in_progress',
      priority: 'critical',
      assignee: 'Sam',
      dueDate: daysFromNow(1),
      tags: ['agents', 'core'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'Design risk radar panel',
      description: 'Surface overdue, blocked, and overloaded assignee signals.',
      status: 'todo',
      priority: 'high',
      assignee: 'Riley',
      dueDate: daysFromNow(4),
      tags: ['ui', 'risk'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'Write onboarding copy for first run',
      description: 'Explain how to ask Maestro agents to plan a sprint or rebalance work.',
      status: 'todo',
      priority: 'medium',
      assignee: 'Casey',
      dueDate: daysFromNow(7),
      tags: ['content'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'Integrate optional LLM API key',
      description: 'Allow users to plug in an OpenAI-compatible key for richer agent replies.',
      status: 'backlog',
      priority: 'medium',
      tags: ['agents', 'integrations'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'QA agent action apply/undo flow',
      description: 'Verify proposed actions can be applied and rolled back cleanly.',
      status: 'review',
      priority: 'high',
      assignee: 'Morgan',
      dueDate: daysFromNow(3),
      tags: ['qa'],
      blockedBy: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: uuid(),
      projectId,
      title: 'Blocked: waiting on design tokens',
      description: 'Cannot finalize status colors until brand tokens are locked.',
      status: 'todo',
      priority: 'low',
      assignee: 'Jordan',
      dueDate: daysFromNow(-1),
      tags: ['blocked', 'design'],
      blockedBy: ['design-tokens'],
      createdAt: now,
      updatedAt: now,
    },
  ]

  return {
    projects: [project],
    tasks,
    messages: [
      {
        id: uuid(),
        role: 'agent',
        agentRole: 'orchestrator',
        content:
          'Welcome to Maestro. I coordinate Planner, Prioritizer, Risk, and Status agents. Ask me to plan a sprint, rebalance priorities, or scan for risks.',
        timestamp: now,
      },
    ],
    insights: [],
    activeProjectId: projectId,
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedState()
    return JSON.parse(raw) as AppState
  } catch {
    return createSeedState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function resetState(): AppState {
  const state = createSeedState()
  saveState(state)
  return state
}
