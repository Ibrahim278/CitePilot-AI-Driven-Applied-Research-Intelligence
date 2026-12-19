# Frontend

React + Vite multi-page app, written in TypeScript. It calls the FastAPI backend over HTTP/JSON and never talks to data sources or the LLM directly.

Needs Node.js 24 (or 22.22+); see `.nvmrc`. Built with Vite, React 19, TypeScript (strict), Tailwind CSS v4, React Router, TanStack Query and Recharts.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest
npm run lint     # oxlint
npm run build    # type check and production build
```

The backend URL comes from `VITE_API_URL` in the repo-root `.env` (default `http://localhost:8000`). Routes are in `src/routes.tsx`. `vercel.json` sends every path to `index.html` so deep links work on Vercel.

| Folder | Contents |
|---|---|
| `src/pages/` | One component per page (routed with React Router) |
| `src/components/` | Reusable UI: paper cards, metric tiles, review widgets, filters, layout |
| `src/charts/` | Recharts charts and the citation network graph |
| `src/api/` | Typed client for the backend endpoints (TanStack Query hooks) |
| `src/types/` | Shared TypeScript types (`Paper`, `PaperMetrics`, `Review`, `Collection`) |
| `src/styles/` | Tailwind config and global styles |
| `public/` | Static assets (logo, favicon) |
