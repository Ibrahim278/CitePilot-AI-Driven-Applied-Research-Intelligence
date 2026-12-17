# Frontend

React + Vite multi-page app, written in TypeScript. It calls the FastAPI backend over HTTP/JSON and never talks to data sources or the LLM directly.

The app itself has not been scaffolded yet. When it is, run `npm create vite@latest . -- --template react-ts` in this folder and keep the folders below.

| Folder | Contents |
|---|---|
| `src/pages/` | One component per page (routed with React Router) |
| `src/components/` | Reusable UI: paper cards, metric tiles, review widgets, filters, layout |
| `src/charts/` | Recharts charts and the citation network graph |
| `src/api/` | Typed client for the backend endpoints (TanStack Query hooks) |
| `src/types/` | Shared TypeScript types (`Paper`, `PaperMetrics`, `Review`, `Collection`) |
| `src/styles/` | Tailwind config and global styles |
| `public/` | Static assets (logo, favicon) |
