export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done'
export type Priority = 'low' | 'medium' | 'high' | 'critical'
export type AgentRole = 'planner' | 'prioritizer' | 'risk' | 'status' | 'orchestrator'

export interface Project {
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  projectId: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assignee?: string
  dueDate?: string
  tags: string[]
  blockedBy: string[]
  createdAt: string
  updatedAt: string
  agentSuggested?: boolean
}

export interface AgentMessage {
  id: string
  role: 'user' | 'agent'
  agentRole?: AgentRole
  content: string
  timestamp: string
  actions?: AgentAction[]
}

export interface AgentAction {
  id: string
  type: 'create_task' | 'update_task' | 'move_task' | 'set_priority' | 'add_risk_note'
  label: string
  payload: Record<string, unknown>
  applied?: boolean
}

export interface AgentInsight {
  id: string
  agentRole: AgentRole
  title: string
  summary: string
  severity: 'info' | 'warning' | 'critical'
  createdAt: string
  relatedTaskIds: string[]
}

export interface AppState {
  projects: Project[]
  tasks: Task[]
  messages: AgentMessage[]
  insights: AgentInsight[]
  activeProjectId: string | null
}
