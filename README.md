# Maestro

**Agentic AI project management** — a multi-agent workspace that plans sprints, rebalances priorities, watches risk, and reports delivery status while you steer the board.

## Features

- **Orchestrator + 4 specialist agents** (Planner, Prioritizer, Risk, Status)
- **Kanban board** with backlog → done columns
- **Propose → approve** agent actions (create, move, prioritize, risk notes)
- **Insight rail** for latest agent findings
- **Local-first** — data in `localStorage`, no API key required

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## How to use agents

In the agent console, try:

- `Plan a sprint for launch`
- `Rebalance priorities`
- `Scan for risks`
- `Status report`
- Or free-form goals — the orchestrator routes to specialists

Apply proposed actions from the chat to update the board.

## Stack

- React 19 + TypeScript + Vite
- Rule-based local agent engine (extensible to LLM APIs)

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start development server |
| `npm run build`| Production build         |
| `npm run preview` | Preview production build |
| `npm run lint` | Lint with oxlint         |
