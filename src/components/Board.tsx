import type { Priority, Task, TaskStatus } from '../types'

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
]

const NEXT: Partial<Record<TaskStatus, TaskStatus>> = {
  backlog: 'todo',
  todo: 'in_progress',
  in_progress: 'review',
  review: 'done',
}

const PREV: Partial<Record<TaskStatus, TaskStatus>> = {
  todo: 'backlog',
  in_progress: 'todo',
  review: 'in_progress',
  done: 'review',
}

interface BoardProps {
  tasks: Task[]
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void
  onDeleteTask: (taskId: string) => void
}

function priorityClass(p: Priority): string {
  return `priority priority--${p}`
}

function isOverdue(task: Task): boolean {
  if (!task.dueDate || task.status === 'done') return false
  return task.dueDate < new Date().toISOString().slice(0, 10)
}

export function Board({ tasks, onUpdateTask, onDeleteTask }: BoardProps) {
  return (
    <div className="board" role="list">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id)
        return (
          <section key={col.id} className="column" aria-label={col.label}>
            <header className="column__head">
              <h2>{col.label}</h2>
              <span className="column__count">{colTasks.length}</span>
            </header>
            <div className="column__body">
              {colTasks.map((task) => (
                <article
                  key={task.id}
                  className={`task ${task.agentSuggested ? 'task--agent' : ''} ${
                    isOverdue(task) ? 'task--overdue' : ''
                  }`}
                  role="listitem"
                >
                  <div className="task__top">
                    <span className={priorityClass(task.priority)}>{task.priority}</span>
                    {task.agentSuggested && <span className="task__badge">Agent</span>}
                  </div>
                  <h3>{task.title}</h3>
                  {task.description && <p>{task.description.split('\n')[0]}</p>}
                  <div className="task__meta">
                    {task.assignee && <span>{task.assignee}</span>}
                    {task.dueDate && (
                      <span className={isOverdue(task) ? 'is-overdue' : ''}>{task.dueDate}</span>
                    )}
                  </div>
                  {task.tags.length > 0 && (
                    <div className="task__tags">
                      {task.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  )}
                  <div className="task__actions">
                    {PREV[task.status] && (
                      <button
                        type="button"
                        onClick={() => onUpdateTask(task.id, { status: PREV[task.status] })}
                      >
                        ←
                      </button>
                    )}
                    {NEXT[task.status] && (
                      <button
                        type="button"
                        onClick={() => onUpdateTask(task.id, { status: NEXT[task.status] })}
                      >
                        →
                      </button>
                    )}
                    <button
                      type="button"
                      className="danger"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      ×
                    </button>
                  </div>
                </article>
              ))}
              {colTasks.length === 0 && <p className="column__empty">Empty</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}
