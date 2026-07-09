import { useState } from 'react'
import type { Project } from '../types'

interface ProjectSidebarProps {
  projects: Project[]
  activeId: string | null
  onSelect: (id: string) => void
  onCreate: (name: string, description: string) => void
}

export function ProjectSidebar({
  projects,
  activeId,
  onSelect,
  onCreate,
}: ProjectSidebarProps) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onCreate(name.trim(), description.trim() || 'New agentic project')
    setName('')
    setDescription('')
    setCreating(false)
  }

  return (
    <div className="projects">
      <div className="projects__head">
        <p className="side-agents__label">Projects</p>
        <button type="button" className="linkish" onClick={() => setCreating((v) => !v)}>
          {creating ? 'Cancel' : '+ New'}
        </button>
      </div>

      {creating && (
        <form className="projects__form" onSubmit={submit}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
            aria-label="Project name"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            aria-label="Project description"
          />
          <button type="submit" className="btn btn--secondary btn--sm">
            Create
          </button>
        </form>
      )}

      <ul className="projects__list">
        {projects.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={`projects__item ${p.id === activeId ? 'is-active' : ''}`}
              onClick={() => onSelect(p.id)}
            >
              <strong>{p.name}</strong>
              <span>{p.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
