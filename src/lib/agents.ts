import { v4 as uuid } from 'uuid'
import type {
  AgentAction,
  AgentInsight,
  AgentMessage,
  AgentRole,
  Priority,
  Task,
  TaskStatus,
} from '../types'

const STATUS_ORDER: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'review', 'done']
const PRIORITY_WEIGHT: Record<Priority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function isOverdue(task: Task): boolean {
  return Boolean(task.dueDate && task.dueDate < today() && task.status !== 'done')
}

function daysUntil(due?: string): number | null {
  if (!due) return null
  const a = new Date(today()).getTime()
  const b = new Date(due).getTime()
  return Math.round((b - a) / 86400000)
}

export interface AgentRunResult {
  message: AgentMessage
  insights: AgentInsight[]
  proposedActions: AgentAction[]
}

function makeAction(
  type: AgentAction['type'],
  label: string,
  payload: Record<string, unknown>,
): AgentAction {
  return { id: uuid(), type, label, payload }
}

function plannerAgent(tasks: Task[], goal: string): AgentRunResult {
  const open = tasks.filter((t) => t.status !== 'done')
  const backlog = open.filter((t) => t.status === 'backlog')
  const actions: AgentAction[] = []
  const insights: AgentInsight[] = []

  const goalLower = goal.toLowerCase()
  const wantsSprint =
    goalLower.includes('sprint') ||
    goalLower.includes('plan') ||
    goalLower.includes('break') ||
    goalLower.includes('roadmap')

  if (wantsSprint || backlog.length > 0) {
    backlog.slice(0, 3).forEach((t) => {
      actions.push(
        makeAction('move_task', `Pull "${t.title}" into To Do`, {
          taskId: t.id,
          status: 'todo' satisfies TaskStatus,
        }),
      )
    })
  }

  if (goalLower.includes('launch') || goalLower.includes('milestone') || wantsSprint) {
    const title = 'Draft launch checklist from agent plan'
    actions.push(
      makeAction('create_task', `Create task: ${title}`, {
        title,
        description: `Generated from goal: "${goal}". Cover QA, docs, rollout, and rollback.`,
        status: 'backlog' satisfies TaskStatus,
        priority: 'high' satisfies Priority,
        tags: ['agent', 'launch'],
      }),
    )
  }

  if (open.length === 0) {
    actions.push(
      makeAction('create_task', 'Create kickoff discovery task', {
        title: 'Discovery: clarify success metrics',
        description: `No open work found. Goal context: ${goal}`,
        status: 'todo' satisfies TaskStatus,
        priority: 'high' satisfies Priority,
        tags: ['agent', 'kickoff'],
      }),
    )
  }

  insights.push({
    id: uuid(),
    agentRole: 'planner',
    title: 'Sprint shape',
    summary: `Planner sees ${open.length} open tasks (${backlog.length} in backlog). Proposed ${actions.length} planning moves.`,
    severity: 'info',
    createdAt: new Date().toISOString(),
    relatedTaskIds: open.slice(0, 5).map((t) => t.id),
  })

  const lines = [
    `**Planner** reviewed ${tasks.length} tasks against your goal.`,
    open.length
      ? `Focus next: ${open
          .slice()
          .sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority])
          .slice(0, 3)
          .map((t) => `"${t.title}"`)
          .join(', ')}.`
      : 'Board is clear — I proposed a kickoff task.',
    actions.length
      ? 'Apply the proposed actions below to reshape the board.'
      : 'No structural changes needed right now.',
  ]

  return {
    message: {
      id: uuid(),
      role: 'agent',
      agentRole: 'planner',
      content: lines.join(' '),
      timestamp: new Date().toISOString(),
      actions,
    },
    insights,
    proposedActions: actions,
  }
}

function prioritizerAgent(tasks: Task[]): AgentRunResult {
  const open = tasks.filter((t) => t.status !== 'done')
  const actions: AgentAction[] = []
  const insights: AgentInsight[] = []

  open.forEach((t) => {
    const until = daysUntil(t.dueDate)
    if (until !== null && until <= 2 && t.priority !== 'critical' && t.priority !== 'high') {
      actions.push(
        makeAction('set_priority', `Raise "${t.title}" to high`, {
          taskId: t.id,
          priority: 'high' satisfies Priority,
        }),
      )
    }
    if (until !== null && until < 0 && t.priority !== 'critical') {
      actions.push(
        makeAction('set_priority', `Mark overdue "${t.title}" as critical`, {
          taskId: t.id,
          priority: 'critical' satisfies Priority,
        }),
      )
    }
  })

  const lowInProgress = open.filter(
    (t) => t.status === 'in_progress' && (t.priority === 'low' || t.priority === 'medium'),
  )
  lowInProgress.slice(0, 2).forEach((t) => {
    actions.push(
      makeAction('set_priority', `Boost active "${t.title}" to high`, {
        taskId: t.id,
        priority: 'high' satisfies Priority,
      }),
    )
  })

  insights.push({
    id: uuid(),
    agentRole: 'prioritizer',
    title: 'Priority pressure',
    summary:
      actions.length > 0
        ? `${actions.length} priority adjustments recommended based on due dates and WIP.`
        : 'Priorities look balanced relative to deadlines.',
    severity: actions.length > 2 ? 'warning' : 'info',
    createdAt: new Date().toISOString(),
    relatedTaskIds: open.filter((t) => isOverdue(t) || (daysUntil(t.dueDate) ?? 99) <= 2).map((t) => t.id),
  })

  return {
    message: {
      id: uuid(),
      role: 'agent',
      agentRole: 'prioritizer',
      content: `**Prioritizer** scored open work by urgency and WIP. ${
        actions.length
          ? `I recommend ${actions.length} priority changes — apply them to rebalance the board.`
          : 'No priority changes needed.'
      }`,
      timestamp: new Date().toISOString(),
      actions,
    },
    insights,
    proposedActions: actions,
  }
}

function riskAgent(tasks: Task[]): AgentRunResult {
  const open = tasks.filter((t) => t.status !== 'done')
  const overdue = open.filter(isOverdue)
  const blocked = open.filter((t) => t.blockedBy.length > 0 || t.tags.includes('blocked'))
  const byAssignee = new Map<string, Task[]>()
  open.forEach((t) => {
    const key = t.assignee || 'Unassigned'
    byAssignee.set(key, [...(byAssignee.get(key) || []), t])
  })
  const overloaded = [...byAssignee.entries()].filter(([, list]) => list.length >= 3)

  const actions: AgentAction[] = []
  const insights: AgentInsight[] = []

  overdue.forEach((t) => {
    actions.push(
      makeAction('add_risk_note', `Flag overdue risk on "${t.title}"`, {
        taskId: t.id,
        note: 'Overdue — needs owner check-in or date reset.',
        tag: 'risk',
      }),
    )
  })

  blocked.forEach((t) => {
    actions.push(
      makeAction('add_risk_note', `Escalate blocker on "${t.title}"`, {
        taskId: t.id,
        note: `Blocked by: ${t.blockedBy.join(', ') || 'unspecified'}`,
        tag: 'blocked',
      }),
    )
  })

  const severity =
    overdue.length + blocked.length >= 3 ? 'critical' : overdue.length || blocked.length ? 'warning' : 'info'

  insights.push({
    id: uuid(),
    agentRole: 'risk',
    title: 'Risk radar',
    summary: `${overdue.length} overdue · ${blocked.length} blocked · ${overloaded.length} overloaded assignees.`,
    severity,
    createdAt: new Date().toISOString(),
    relatedTaskIds: [...overdue, ...blocked].map((t) => t.id),
  })

  const overloadLine =
    overloaded.length > 0
      ? ` Load hotspots: ${overloaded.map(([name, list]) => `${name} (${list.length})`).join(', ')}.`
      : ''

  return {
    message: {
      id: uuid(),
      role: 'agent',
      agentRole: 'risk',
      content: `**Risk** scan complete. ${overdue.length} overdue, ${blocked.length} blocked.${overloadLine} Review proposed risk flags below.`,
      timestamp: new Date().toISOString(),
      actions,
    },
    insights,
    proposedActions: actions,
  }
}

function statusAgent(tasks: Task[]): AgentRunResult {
  const counts = STATUS_ORDER.reduce(
    (acc, s) => {
      acc[s] = tasks.filter((t) => t.status === s).length
      return acc
    },
    {} as Record<TaskStatus, number>,
  )
  const done = counts.done
  const total = tasks.length || 1
  const pct = Math.round((done / total) * 100)
  const wip = counts.in_progress
  const actions: AgentAction[] = []
  const insights: AgentInsight[] = []

  const stuckReview = tasks.filter((t) => t.status === 'review')
  stuckReview.slice(0, 2).forEach((t) => {
    const until = daysUntil(t.dueDate)
    if (until !== null && until <= 1) {
      actions.push(
        makeAction('move_task', `Nudge "${t.title}" — due soon, still in review`, {
          taskId: t.id,
          status: 'review' satisfies TaskStatus,
        }),
      )
    }
  })

  insights.push({
    id: uuid(),
    agentRole: 'status',
    title: 'Delivery pulse',
    summary: `${pct}% complete · ${wip} in progress · ${counts.todo} ready · ${counts.backlog} backlog.`,
    severity: wip > 4 ? 'warning' : 'info',
    createdAt: new Date().toISOString(),
    relatedTaskIds: tasks.filter((t) => t.status === 'in_progress').map((t) => t.id),
  })

  return {
    message: {
      id: uuid(),
      role: 'agent',
      agentRole: 'status',
      content: `**Status** report: **${pct}%** done across ${tasks.length} tasks. Pipeline — backlog ${counts.backlog}, todo ${counts.todo}, doing ${counts.in_progress}, review ${counts.review}, done ${counts.done}.${
        wip > 4 ? ' WIP looks high; consider finishing before starting more.' : ''
      }`,
      timestamp: new Date().toISOString(),
      actions,
    },
    insights,
    proposedActions: actions,
  }
}

function detectIntent(input: string): AgentRole | 'all' {
  const t = input.toLowerCase()
  if (t.includes('risk') || t.includes('blocker') || t.includes('overdue') || t.includes('danger'))
    return 'risk'
  if (t.includes('priorit') || t.includes('urgent') || t.includes('rebalance')) return 'prioritizer'
  if (t.includes('status') || t.includes('progress') || t.includes('report') || t.includes('pulse'))
    return 'status'
  if (t.includes('plan') || t.includes('sprint') || t.includes('break down') || t.includes('roadmap'))
    return 'planner'
  if (t.includes('help') || t.includes('what can') || t.trim() === '') return 'orchestrator'
  return 'all'
}

function orchestratorHelp(): AgentRunResult {
  return {
    message: {
      id: uuid(),
      role: 'agent',
      agentRole: 'orchestrator',
      content:
        'I am **Maestro**, your project orchestrator. Try: “Plan a sprint”, “Rebalance priorities”, “Scan for risks”, or “Status report”. I will route work to specialist agents and propose board actions you can apply.',
      timestamp: new Date().toISOString(),
      actions: [],
    },
    insights: [],
    proposedActions: [],
  }
}

/** Local multi-agent orchestrator — no API key required. */
export function runAgents(input: string, tasks: Task[]): AgentRunResult {
  const intent = detectIntent(input)
  const projectTasks = tasks

  if (intent === 'orchestrator') return orchestratorHelp()
  if (intent === 'planner') return plannerAgent(projectTasks, input)
  if (intent === 'prioritizer') return prioritizerAgent(projectTasks)
  if (intent === 'risk') return riskAgent(projectTasks)
  if (intent === 'status') return statusAgent(projectTasks)

  // Full orchestration: run all specialists and merge
  const planner = plannerAgent(projectTasks, input)
  const prioritizer = prioritizerAgent(projectTasks)
  const risk = riskAgent(projectTasks)
  const status = statusAgent(projectTasks)

  const allActions = [
    ...planner.proposedActions,
    ...prioritizer.proposedActions,
    ...risk.proposedActions,
  ].slice(0, 8)

  const insights = [...planner.insights, ...prioritizer.insights, ...risk.insights, ...status.insights]

  return {
    message: {
      id: uuid(),
      role: 'agent',
      agentRole: 'orchestrator',
      content: [
        `**Orchestrator** ran Planner → Prioritizer → Risk → Status on your request.`,
        status.message.content.replace('**Status** report: ', 'Pulse: '),
        risk.insights[0]?.summary ? `Risks: ${risk.insights[0].summary}` : '',
        allActions.length
          ? `I prepared ${allActions.length} actions for you to review.`
          : 'Board looks stable — no actions proposed.',
      ]
        .filter(Boolean)
        .join(' '),
      timestamp: new Date().toISOString(),
      actions: allActions,
    },
    insights,
    proposedActions: allActions,
  }
}

export const AGENT_META: Record<
  AgentRole,
  { label: string; blurb: string; accent: string }
> = {
  orchestrator: {
    label: 'Orchestrator',
    blurb: 'Routes goals to specialist agents',
    accent: 'var(--accent)',
  },
  planner: {
    label: 'Planner',
    blurb: 'Breaks goals into board moves',
    accent: 'var(--teal)',
  },
  prioritizer: {
    label: 'Prioritizer',
    blurb: 'Scores urgency vs capacity',
    accent: 'var(--gold)',
  },
  risk: {
    label: 'Risk',
    blurb: 'Finds overdue & blockers',
    accent: 'var(--coral)',
  },
  status: {
    label: 'Status',
    blurb: 'Delivery pulse & WIP',
    accent: 'var(--sky)',
  },
}
