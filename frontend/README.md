# Cognigraph Frontend

Next.js 16 application with Tailwind CSS v4, React Three Fiber, and React Flow.

## Scripts

```bash
npm run dev      # Start dev server on :3000 (Turbopack)
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # Run ESLint
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api` | Backend API base URL |

## Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | Landing | Hero with 3D graph, features, trust bar, use case timeline |
| `/dashboard` | Dashboard | Query input, React Flow graph, reasoning path, node inspector |
| `/ingest` | Ingestion | Form to feed documents into the knowledge graph |
| `/diff` | Timeline | Temporal state change viewer for entities |
| `/about` | About | Architecture docs, tech stack, API reference |

## Key Dependencies

- **@react-three/fiber** + **drei** -- 3D visualization (HeroGraph3D component)
- **@xyflow/react** -- 2D graph canvas (Dashboard)
- **next-themes** -- Dark/light mode with class strategy
- **lucide-react** -- Icons
