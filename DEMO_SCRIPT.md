Enterprise data contradicts itself every single day. Engineering deprecates a feature. Sales keeps promising it to prospects. Procurement logs one lead time, Logistics records another. These contradictions go undetected — until they cost real money.

This is Inferarc — an inference-first graph memory layer for enterprises. It ingests knowledge with full provenance, reasons across organizational boundaries, and surfaces contradictions automatically. Every AI-driven decision gets an auditable trail.

## The Problem with AI Memory Today

Most organizations rely on approaches that were never designed for this. Traditional RAG treats every document as an isolated chunk — no notion of time, no conflict awareness, no audit trail. Static knowledge graphs freeze your data at the moment they were built and break silently as teams evolve.

Inferarc is different. Every fact enters the graph anchored to its source, its timestamp, and its department. The system reasons across the graph in real time and detects semantic conflicts automatically.

Three core capabilities. First — temporal knowledge ingestion. Nothing enters the graph without provenance. Second — multi-hop reasoning. The system follows causal chains across departments, not just keyword matches. Third — semantic conflict detection. When data contradicts itself, Inferarc flags it before it reaches production.

## The Decision Audit Problem

Here's a real scenario. Engineering deprecates a feature. Sales, unaware, promises that same feature to a prospect. Inferarc detects the contradiction, alerts both teams, and provides the full audit trail. That's the core value proposition.

## What Happens Without Inferarc

Now let's see what happens when you ask a general-purpose LLM the same question. I'm feeding ChatGPT the same two data points we use in Inferarc — one says Wireless Headphones Pro is in stock, the other says it's backordered.

Notice what happened. ChatGPT gave us an answer — but it didn't flag that these two sources directly contradict each other. It just picked whichever seemed more recent. No conflict detection. No source provenance. No audit trail.

Gemini does the same thing. It synthesizes an answer but silently ignores the contradiction. This is exactly the gap Inferarc fills. When we query this on the dashboard in a moment, you'll see Inferarc explicitly flag these conflicts with severity levels and source attribution. That's the difference between retrieval and reasoning.

## Authentication

Let's sign in. Inferarc supports email and password authentication as well as Google OAuth. Every user gets their own isolated knowledge graph — your data never mixes with another organization's.

I'll sign in with Google. The OAuth flow completes, and we land directly on the reasoning dashboard. Notice the protected navigation — Dashboard, Ingest, Memory, and Timeline are only accessible after authentication.

## About Inferarc

Before we dive into the product, let's look at the positioning. Inferarc is an inference-first alternative to tools like Zep, Graphiti, and Mem0. Those tools handle temporal graphs or memory sync — but none of them combine inference, conflict detection, and per-user temporal reasoning in a single API.

The approach is three steps. Ingest — raw documents are parsed into entity-relationship triplets with temporal anchors. Reason — multi-hop traversal traces dependencies across the graph. Detect — semantic conflict detection flags contradictions automatically.

The enterprise use cases range from cross-department conflict detection and supply chain tracking to compliance auditing and multi-vendor management. Any organization where multiple teams generate overlapping knowledge is a fit.

Under the hood — FastAPI, Neo4j, LangChain, and LangGraph on the backend. Next.js, React Flow, and Three.js on the frontend. Eleven API endpoints are exposed for full programmatic access.

## Reasoning Dashboard

Here's the reasoning dashboard. The graph is empty — let's populate it. I'll click Seed Demo Data, which ingests a realistic supply-chain dataset with forty documents spanning eight departments.

Done. Look at the stats bar — we now have dozens of entities, relationships, and — importantly — multiple conflicts detected automatically during ingestion. These came from real contradictions in the dataset. A warehouse log says in stock, a sales report says backordered. Same product, same date, different departments.

Now let's query the graph. I'll ask — what is the status of Wireless Headphones Pro? This triggers a multi-hop reasoning pipeline powered by LangGraph.

## Conflict-Aware Answers

The answer comes back with a confidence score. But unlike ChatGPT or Gemini — look at that red conflict banner. Inferarc explicitly flags that this entity has contradicting data from different sources. The graph visualization shows the entity, its relationships, and the conflicting nodes highlighted. That's the difference — not just an answer, but a full reasoning trail with conflict awareness.

Click any node to inspect it. The sidebar shows the entity's properties, source document, timestamp, and conflict status. Full provenance for every piece of data in the graph.

The reasoning path below shows every step the system took — entity extraction, graph traversal across hops, conflict detection, and answer synthesis. This is auditable AI reasoning.

## Predict and Explain

With a node selected, I can click Predict. The system analyzes the entity's graph context and temporal history to forecast likely future states.

And Explain takes the last reasoning result and produces a plain-English explanation — citing specific evidence and sources. This is what makes Inferarc an inference engine, not just a retrieval tool.

## Knowledge Ingestion

The ingestion page is where you feed data into the graph. Each document requires a source name, department, event date, and content. The system extracts entity-relationship triplets automatically.

Bulk mode lets you ingest hundreds of documents in a single batch. There's also the Upload Dataset button on the dashboard for CSV files. Every ingestion runs conflict detection in real time.

## Memory Recall

The Memory page is for context retrieval. Think of it as intelligent recall — you ask a question and the system pulls relevant facts from your knowledge graph, ranked by temporal recency and relevance.

I'll search for Smart Thermostat delivery details. The system returns a context summary generated from the matching memories, individual fact cards with full source attribution, and — again — conflict flags where data contradicts. Each memory traces back to its originating document and timestamp.

## Temporal Timeline

The Temporal Diff page tracks how any entity's properties have changed over time. I'll search for Carbon Fiber Bike Frame.

Here's the full audit trail. Each state change shows the timestamp, the property that changed, old and new values, and which source document reported it. Conflict markers highlight where different departments reported contradicting information. You can export this entire timeline as a CSV for compliance audits.

## Pricing

Pricing scales with your knowledge graph. The Basic plan at seven ninety-nine a month covers fifty document ingestions and a hundred reasoning queries — ideal for solo analysts. The Premium plan at forty-nine dollars per year unlocks unlimited ingestions, unlimited queries, bulk ingestion, graph export, the full temporal diff engine, Neo4j persistence, webhook alerts, and priority support.

Inferarc — inference-first graph memory. Detect conflicts. Trace decisions. Audit reasoning.
