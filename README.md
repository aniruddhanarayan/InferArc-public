# Cognigraph

Inference-first graph memory layer for enterprises. Cognigraph ingests organizational knowledge with full provenance, reasons across departmental boundaries using multi-hop graph traversal, and surfaces semantic contradictions automatically -- so every AI-driven decision comes with an auditable trail.

## What It Does

Enterprise organizations generate knowledge across dozens of departments. When Engineering deprecates a feature that Sales is still promising to prospects, or when Procurement records a different lead time than Logistics, these contradictions go undetected until they cause real damage.

Cognigraph solves this by treating enterprise knowledge as a **temporal knowledge graph** where every fact is anchored to its source document, timestamp, and originating department. Instead of flat vector retrieval (traditional RAG), it uses structured graph traversal with semantic conflict detection.

### Core Capabilities

**Temporal Knowledge Ingestion** -- Documents are parsed into entity-relationship triplets. Each triplet carries provenance metadata: source file, event timestamp, ingestion timestamp, and department. Entities are merged via resolution, and every new fact is checked against existing data for contradictions.

**Multi-Hop Reasoning** -- Queries are answered by traversing the graph across multiple relationship hops. This surfaces hidden dependencies that span departments -- connections no single team would discover in isolation. The traversal depth is configurable (1-5 hops).

**Semantic Conflict Detection** -- When new data contradicts existing facts (e.g., a status changed from "Active" to "Deprecated" by different sources), the system flags it with severity levels, records both versions, and preserves the full audit trail.

**Temporal Diff Engine** -- Track how any entity's properties have changed over time. Produces a chronological timeline of state changes with old/new values, sources, and conflict markers.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 16)                 │
│  Landing Page  │  Dashboard  │  Ingest  │  Diff  │ About│
│  Three.js 3D   │  React Flow │  Forms   │Timeline│ Docs │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP/JSON
┌────────────────────────┴────────────────────────────────┐
│                   Backend (FastAPI)                      │
│  /api/ingest  │  /api/reason  │  /api/diff  │  /api/seed│
├─────────────────────────────────────────────────────────┤
│               Service Layer                             │
│  Ingestion Service  │  Reasoning Service  │  Temporal   │
│  - Triplet extract  │  - Graph traversal  │  - State    │
│  - Conflict detect  │  - Path building    │    tracking │
│  - Neo4j storage    │  - Answer synthesis │  - Timeline │
├─────────────────────────────────────────────────────────┤
│             LangGraph Reasoning Pipeline                │
│  extract_entities → traverse_graph → check_conflicts    │
│                    → synthesize_answer                   │
├─────────────────────────────────────────────────────────┤
│                 Storage Layer                            │
│        Neo4j (production)  │  In-Memory (dev fallback)  │
└─────────────────────────────────────────────────────────┘
```

### Backend

- **FastAPI** with async endpoints, CORS middleware, and lifespan management
- **Neo4j** graph database for production storage with automatic constraint/index creation
- **In-memory fallback** -- the entire backend works without Neo4j installed, using a Python dict store. Neo4j is attempted on startup; if unavailable, all services transparently switch to in-memory mode.
- **LangGraph** state machine pipeline with 4 nodes for structured reasoning. Falls back to sequential execution if LangGraph is not installed.
- **Pattern-based triplet extraction** -- matches 11 common B2B relationship patterns (HAS_STATUS, HAS_LEAD_TIME, ASSIGNED_TO, DEPENDS_ON, etc.) with regex-based entity/value extraction

### Frontend

- **Next.js 16** App Router with TypeScript and Tailwind CSS v4
- **React Three Fiber + drei** -- 3D interactive knowledge graph on the landing page (7 department nodes with edges, conflict indicators, auto-rotation, orbit controls)
- **React Flow (@xyflow/react)** -- 2D graph visualization on the dashboard with custom node components, click-to-inspect sidebar
- **next-themes** -- dark/light mode with system detection and smooth CSS transitions
- **Geist** font family (Sans + Mono) via next/font

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend Framework | Next.js (App Router) | 16.1.6 |
| UI Library | React | 19.2.3 |
| Styling | Tailwind CSS | 4.x |
| 3D Visualization | Three.js + React Three Fiber + drei | 0.182 / 9.5 / 10.7 |
| 2D Graph | @xyflow/react (React Flow) | 12.10 |
| Icons | lucide-react | 0.563 |
| Theme | next-themes | 0.4.6 |
| Backend Framework | FastAPI | 0.115.6 |
| Graph Database | Neo4j | 5.27 driver |
| LLM Orchestration | LangChain + LangGraph | 0.3.14 / 0.2.60 |
| Validation | Pydantic | 2.10.4 |
| Server | Uvicorn | 0.34.0 |
| Language | TypeScript (frontend), Python 3.9+ (backend) | |

## Project Structure

```
b2b-saas-spc/
├── backend/
│   ├── main.py                          # FastAPI app entry point
│   ├── requirements.txt                 # Python dependencies
│   ├── .env                             # Environment variables (not committed)
│   ├── .gitignore
│   └── app/
│       ├── api/
│       │   └── routes.py                # All API endpoint handlers
│       ├── core/
│       │   ├── config.py                # Settings via pydantic-settings
│       │   └── database.py              # Neo4j driver singleton + fallback
│       ├── graph/
│       │   └── reasoning_graph.py       # LangGraph 4-node pipeline
│       ├── models/
│       │   └── schemas.py               # Pydantic request/response models
│       └── services/
│           ├── ingestion.py             # Triplet extraction + conflict detection
│           ├── reasoning.py             # Multi-hop graph traversal + answers
│           └── temporal.py              # Entity state change timeline
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── postcss.config.mjs
│   └── src/
│       ├── app/
│       │   ├── layout.tsx               # Root layout (Navbar, Footer, ThemeProvider)
│       │   ├── globals.css              # Tailwind v4 config, dark mode, transitions
│       │   ├── page.tsx                 # Landing page with 3D hero graph
│       │   ├── dashboard/page.tsx       # Reasoning dashboard with React Flow
│       │   ├── ingest/page.tsx          # Knowledge ingestion form
│       │   ├── diff/page.tsx            # Temporal diff timeline viewer
│       │   └── about/page.tsx           # Architecture docs and API reference
│       ├── components/
│       │   ├── HeroGraph3D.tsx          # Three.js 3D knowledge graph
│       │   ├── GraphNode.tsx            # Custom React Flow node (color-coded)
│       │   ├── NodeSidebar.tsx          # Entity detail sidebar panel
│       │   ├── Navbar.tsx               # Sticky navigation header
│       │   ├── Footer.tsx               # 4-column footer
│       │   ├── ThemeProvider.tsx         # next-themes wrapper
│       │   └── ThemeToggle.tsx          # Dark/light mode toggle button
│       └── lib/
│           └── api.ts                   # Typed API client (fetch wrappers)
│
└── README.md
```

## Setup

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.9+
- **Neo4j** (optional -- the app works without it using in-memory storage)

### Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate        # Linux/macOS
venv\Scripts\activate           # Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your values:
#   NEO4J_URI=bolt://localhost:7687
#   NEO4J_USER=neo4j
#   NEO4J_PASSWORD=your-password
#   OPENAI_API_KEY=sk-your-key    (optional, not used in current version)

# Start the server
python main.py
# Or with uvicorn directly:
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The backend runs on `http://localhost:8000`. API docs are auto-generated at `http://localhost:8000/docs` (Swagger UI).

If Neo4j is not running, you'll see:
```
WARNING - Neo4j not available: ... Using in-memory fallback.
```
This is expected. All functionality works with the in-memory store.

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend runs on `http://localhost:3000`.

To point the frontend at a different backend URL, set the environment variable:
```bash
NEXT_PUBLIC_API_URL=http://your-backend:8000/api npm run dev
```

### Production Build (Frontend)

```bash
cd frontend
npm run build    # Compiles and optimizes
npm run start    # Serves the production build on :3000
```

### Neo4j Setup (Optional)

If you want persistent graph storage instead of the in-memory fallback:

**Option A: Neo4j Desktop**
1. Download from https://neo4j.com/download/
2. Create a new project and database
3. Set the password in your `.env` file
4. Start the database

**Option B: Neo4j Aura (Cloud)**
1. Create a free instance at https://neo4j.com/cloud/aura/
2. Copy the connection URI (starts with `neo4j+s://`)
3. Set `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` in `.env`

**Option C: Docker**
```bash
docker run -d \
  --name cognigraph-neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/cognigraph \
  neo4j:5
```

On startup, the backend automatically creates these constraints/indexes:
- Unique constraint on `Entity.entity_id`
- Index on `Entity.name`
- Index on `Episode.event_time`

## API Reference

All endpoints are prefixed with `/api`.

### `GET /api/health`

Returns service status and Neo4j connection state.

```json
{
  "status": "healthy",
  "service": "Cognigraph API",
  "neo4j": "connected"
}
```

### `POST /api/ingest`

Ingest a document into the temporal knowledge graph. Extracts entity-relationship triplets, detects conflicts against existing data, and stores everything with full provenance.

**Request:**
```json
{
  "source": "engineering_spec_v3.pdf",
  "content": "Feature Alpha status is now Deprecated as of Q4 review.",
  "metadata": {
    "department": "Engineering",
    "event_date": "2025-11-15"
  }
}
```

**Response:**
```json
{
  "status": "ingested",
  "entities_extracted": 1,
  "relationships_created": 1,
  "conflicts_detected": [],
  "triplets": [
    {
      "subject": "Feature Alpha",
      "relation": "HAS_STATUS",
      "object": "Deprecated"
    }
  ]
}
```

When a conflict is detected (e.g., Sales says Feature Alpha is "Available" after Engineering said "Deprecated"):
```json
{
  "conflicts_detected": [
    {
      "entity": "Feature Alpha",
      "property": "HAS_STATUS",
      "old_value": "Deprecated",
      "new_value": "Available",
      "old_source": "engineering_spec_v3.pdf",
      "new_source": "sales_playbook_q1.pdf",
      "severity": "HIGH"
    }
  ]
}
```

### `POST /api/reason`

Query the knowledge graph with multi-hop reasoning.

**Request:**
```json
{
  "query": "Feature Alpha",
  "depth": 2
}
```

**Response:**
```json
{
  "query": "Feature Alpha",
  "answer": "Found 4 related entities with 1 conflict(s). Semantic contradictions detected.",
  "confidence": 0.4,
  "nodes": [
    {
      "id": "node_feature_alpha",
      "label": "Feature Alpha",
      "type": "Entity",
      "has_conflict": true,
      "valid_at": "2025-11-15",
      "source": "engineering_spec_v3.pdf",
      "properties": { "name": "Feature Alpha" }
    }
  ],
  "edges": [
    {
      "id": "edge_abc123",
      "source": "node_feature_alpha",
      "target": "node_deprecated",
      "label": "HAS_STATUS",
      "properties": { "source": "engineering_spec_v3.pdf" }
    }
  ],
  "reasoning_path": [
    "Found 4 entities related to 'Feature Alpha'",
    "Feature Alpha --[HAS_STATUS]--> Deprecated",
    "Feature Alpha --[HAS_STATUS]--> Available",
    "WARNING: 1 semantic conflict(s) detected",
    "  Conflict: Conflicting data detected for Feature Alpha"
  ],
  "conflicts": [
    {
      "node_id": "node_feature_alpha",
      "entity": "Feature Alpha",
      "message": "Conflicting data detected for Feature Alpha"
    }
  ]
}
```

Confidence levels: `0.85` (clean results), `0.4` (conflicts found), `0.0` (no results).

### `POST /api/diff`

Get the temporal state change timeline for an entity.

**Request:**
```json
{
  "entity_id": "Feature Alpha",
  "start_date": "2025-01-01",
  "end_date": "2026-12-31"
}
```

**Response:**
```json
{
  "entity_id": "Feature Alpha",
  "entity_name": "Feature Alpha",
  "total_changes": 2,
  "conflicts_found": 1,
  "timeline": [
    {
      "timestamp": "2025-11-15",
      "property": "HAS_STATUS",
      "old_value": null,
      "new_value": "Deprecated",
      "source": "engineering_spec_v3.pdf",
      "has_conflict": false
    },
    {
      "timestamp": "2026-02-01",
      "property": "HAS_STATUS",
      "old_value": "Deprecated",
      "new_value": "Available",
      "source": "sales_playbook_q1.pdf",
      "has_conflict": true
    }
  ]
}
```

### `POST /api/seed`

Seeds the graph with 10 demo documents containing 2 deliberate conflicts for testing.

**Seeded conflicts:**

| Entity | Conflict | Source A | Source B |
|--------|----------|----------|----------|
| Feature Alpha | Status: Deprecated vs Available | Engineering (2025-11-15) | Sales (2026-02-01) |
| Supplier Nexus | Lead time: 14 days vs 21 days | Logistics (2025-09-20) | Procurement (2026-01-10) |

**Response:**
```json
{
  "status": "seeded",
  "documents_processed": 10,
  "total_conflicts_detected": 2,
  "details": [
    { "source": "engineering_spec_v3.pdf", "entities": 1, "relationships": 1, "conflicts": 0 },
    { "source": "sales_playbook_q1.pdf", "entities": 1, "relationships": 1, "conflicts": 1 }
  ]
}
```

## Usage Walkthrough

1. **Start both servers** (backend on :8000, frontend on :3000)

2. **Seed demo data** -- Go to the Dashboard (`/dashboard`) and click "Seed Demo Data". This ingests 10 documents with 2 built-in conflicts.

3. **Query the graph** -- Type "Feature Alpha" in the search bar and click "Reason". The system will:
   - Find all entities matching the query
   - Traverse relationships up to N hops deep
   - Detect that Engineering says "Deprecated" while Sales says "Available"
   - Return the answer with a conflict warning and 40% confidence
   - Render the subgraph in the React Flow canvas

4. **Inspect nodes** -- Click any node in the graph to open the sidebar showing temporal metadata, source document, and conflict details.

5. **View timeline** -- Go to Temporal Diff (`/diff`), enter "Feature Alpha", and click "View Timeline" to see the chronological state changes with the conflict highlighted.

6. **Ingest your own data** -- Go to Knowledge Ingestion (`/ingest`), fill in a source name, department, date, and content. The system extracts triplets and checks for conflicts in real time.

## How Conflict Detection Works

When a new document is ingested:

1. **Triplet extraction** -- The content is parsed for entity-relationship patterns. "Feature Alpha status is now Deprecated" produces `(Feature Alpha) --[HAS_STATUS]--> (Deprecated)`.

2. **Conflict check** -- The system queries existing data for the same entity+relation pair. If `Feature Alpha:HAS_STATUS` already has a value and the new value differs, a conflict is recorded.

3. **Severity assignment** -- Status changes (`HAS_STATUS`) are flagged as `HIGH` severity. Other property changes (lead times, prices) are `MEDIUM`.

4. **Storage** -- Both the old and new facts are preserved in the graph. The entity is marked with `has_conflict: true`. The conflict metadata (old value, new value, both sources, both timestamps) is returned in the API response.

5. **Reasoning impact** -- When a query touches a conflicted entity, the confidence score drops from 0.85 to 0.4, and the reasoning path includes explicit conflict warnings.

## Recognized Relationship Patterns

The ingestion service recognizes these patterns in document text:

| Pattern Keywords | Extracted Relation |
|------------------|--------------------|
| lead time, delivery | `HAS_LEAD_TIME` |
| status, is now, changed to | `HAS_STATUS` |
| price, cost, pricing | `HAS_PRICE` |
| deadline, due date, due by | `HAS_DEADLINE` |
| assigned to, owned by, responsible | `ASSIGNED_TO` |
| depends on, requires, blocked by | `DEPENDS_ON` |
| approved, signed off, confirmed | `APPROVED_BY` |
| deprecated, removed, discontinued | `HAS_STATUS` |
| available, active, enabled | `HAS_STATUS` |
| bought, purchased, ordered | `PURCHASED` |
| supplies, provides, delivers | `SUPPLIES` |

Entities are extracted via capitalized word sequences. Values are extracted via numbers with units or quoted strings. If no pattern matches, a generic `MENTIONED_IN` relation is created.

## Graph Data Model (Neo4j)

```
(:Entity {name, entity_id, type, has_conflict, created_at})
    -[:RELATION {type, source, event_time, ingestion_time, has_conflict}]->
(:Entity {name, value, type})

(:Entity) -[:MENTIONED_IN]-> (:Episode {source, event_time, ingestion_time})
```

**Constraints:**
- `Entity.entity_id` is unique
- `Entity.name` is indexed
- `Episode.event_time` is indexed

## Dark Mode

The frontend supports system-detected and manual dark/light mode switching. Implementation details:

- **Tailwind CSS v4** uses `@media (prefers-color-scheme)` by default for `dark:` variants. Since `next-themes` uses a class-based strategy (adds `.dark` to `<html>`), the CSS includes `@custom-variant dark (&:where(.dark, .dark *))` to override this.
- All elements have 300ms CSS transitions on background-color, color, border-color, box-shadow, fill, and stroke for smooth theme switching.
- The Three.js canvas is excluded from transitions (`canvas { transition: none !important }`) to avoid performance issues.
- React Flow controls and backgrounds have explicit dark mode CSS overrides.

## License

This project is proprietary. All rights reserved.
