import Link from "next/link";
import { Shield, Truck, FileCheck, Layers, Users, Database } from "lucide-react";

const useCases = [
  {
    icon: Shield,
    title: "Cross-Department Conflict Detection",
    description:
      "Automatically flag when Sales promises contradict Engineering timelines or when procurement terms conflict with legal requirements.",
  },
  {
    icon: Truck,
    title: "Supply Chain Tracking",
    description:
      "Monitor supplier lead times, delivery commitments, and SLA changes across multiple vendors with temporal audit trails.",
  },
  {
    icon: FileCheck,
    title: "Compliance & Audit Export",
    description:
      "Export full entity timelines as CSV for regulatory audits. Every fact is anchored to its source document and timestamp.",
  },
  {
    icon: Layers,
    title: "Bulk Document Ingestion",
    description:
      "Ingest hundreds of documents in a single batch. The system extracts entities, relationships, and detects conflicts at scale.",
  },
  {
    icon: Users,
    title: "Multi-Vendor Management",
    description:
      "Track relationships and commitments across multiple vendors. Detect when overlapping contracts introduce conflicting terms.",
  },
  {
    icon: Database,
    title: "Knowledge Base Integrity",
    description:
      "Maintain a single source of truth across your organization. Semantic conflict detection prevents stale or contradictory facts.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-semibold text-neutral-900 dark:text-white mb-4">
          About Inferarc
        </h1>
        <p className="text-lg text-neutral-500 dark:text-neutral-400 leading-relaxed mb-12">
          An inference-first graph memory layer built for enterprises that need
          auditable, conflict-aware AI reasoning.
        </p>

        <div className="prose-like space-y-10">
          <section>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">
              The Problem
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Traditional AI memory relies on vector search &mdash; a flat retrieval mechanism
              prone to semantic drift and context blindness. When your sales team promises
              a feature that engineering deprecated three months ago, standard RAG retrieves
              both documents and gets confused. There is no mechanism to detect that these
              facts contradict each other, or to trace which one is temporally authoritative.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">
              Our Approach
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-4">
              Inferarc transforms raw organizational data into a Temporal Knowledge Graph
              where every fact is anchored to its source, timestamp, and department. Instead
              of similarity-based retrieval, we use multi-hop graph traversal with semantic
              consistency checks.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">Ingest</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Extract entity-relationship triplets from documents, emails, and internal tools.
                  Every fact gets a temporal anchor.
                </p>
              </div>
              <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">Reason</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Multi-hop traversal traces dependencies across the graph. The system follows
                  causal chains, not just keyword matches.
                </p>
              </div>
              <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1">Detect</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Semantic conflict detection flags contradictions automatically, identifying
                  which source is temporally authoritative.
                </p>
              </div>
            </div>
          </section>

          {/* Enterprise Use Cases */}
          <section>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">
              Enterprise Use Cases
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {useCases.map((uc) => (
                <div
                  key={uc.title}
                  className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800"
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    <uc.icon size={16} className="text-neutral-500 dark:text-neutral-400 shrink-0" />
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                      {uc.title}
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {uc.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">
              Technical Architecture
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-3">
              The system is built on three layers:
            </p>
            <ul className="space-y-3">
              <li className="flex gap-3 text-sm text-neutral-600 dark:text-neutral-300">
                <span className="font-mono text-xs text-neutral-400 dark:text-neutral-500 mt-0.5 shrink-0">01</span>
                <div>
                  <span className="font-medium text-neutral-900 dark:text-white">Data Ingestion Layer</span> &mdash;
                  Entity resolution with automatic merging, episodic anchoring with mandatory
                  event_time and ingestion_time, and pattern-based triplet extraction.
                </div>
              </li>
              <li className="flex gap-3 text-sm text-neutral-600 dark:text-neutral-300">
                <span className="font-mono text-xs text-neutral-400 dark:text-neutral-500 mt-0.5 shrink-0">02</span>
                <div>
                  <span className="font-medium text-neutral-900 dark:text-white">Reasoning Layer</span> &mdash;
                  LangGraph-powered multi-step pipeline with entity extraction, graph traversal,
                  conflict detection, and answer synthesis. Backed by Neo4j for production
                  and in-memory fallback for development.
                </div>
              </li>
              <li className="flex gap-3 text-sm text-neutral-600 dark:text-neutral-300">
                <span className="font-mono text-xs text-neutral-400 dark:text-neutral-500 mt-0.5 shrink-0">03</span>
                <div>
                  <span className="font-medium text-neutral-900 dark:text-white">Temporal Diff Engine</span> &mdash;
                  Tracks state changes over time for any entity, producing a full audit trail
                  with conflict markers for regulatory compliance and decision tracing.
                </div>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">
              Stack
            </h2>
            <div className="flex flex-wrap gap-2">
              {["FastAPI", "Neo4j", "LangChain", "LangGraph", "Next.js", "React Flow", "Tailwind CSS", "TypeScript", "Python"].map((tech) => (
                <span
                  key={tech}
                  className="px-3 py-1 text-xs font-mono rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400"
                >
                  {tech}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-3">
              API Endpoints
            </h2>
            <div className="space-y-2 font-mono text-xs">
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">POST</span>
                <span className="text-neutral-900 dark:text-white">/api/ingest</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Ingest a single document</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">POST</span>
                <span className="text-neutral-900 dark:text-white">/api/ingest/bulk</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Bulk ingest multiple documents</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-blue-600 dark:text-blue-400 font-semibold shrink-0">POST</span>
                <span className="text-neutral-900 dark:text-white">/api/reason</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Multi-hop reasoning query</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-amber-600 dark:text-amber-400 font-semibold shrink-0">POST</span>
                <span className="text-neutral-900 dark:text-white">/api/diff</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Temporal state diff for an entity</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">GET</span>
                <span className="text-neutral-900 dark:text-white">/api/stats</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Graph statistics and counts</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">GET</span>
                <span className="text-neutral-900 dark:text-white">/api/export/graph</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Export full graph as JSON</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">GET</span>
                <span className="text-neutral-900 dark:text-white">/api/export/timeline</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Export entity timeline as CSV</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">POST</span>
                <span className="text-neutral-900 dark:text-white">/api/webhooks</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Register a conflict webhook</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">GET</span>
                <span className="text-neutral-900 dark:text-white">/api/webhooks</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">List registered webhooks</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-red-600 dark:text-red-400 font-semibold shrink-0">DELETE</span>
                <span className="text-neutral-900 dark:text-white">/api/webhooks/&#123;id&#125;</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Remove a webhook</span>
              </div>
              <div className="flex gap-3 p-3 rounded-md bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">GET</span>
                <span className="text-neutral-900 dark:text-white">/api/health</span>
                <span className="text-neutral-400 dark:text-neutral-500 ml-auto">Service health check</span>
              </div>
            </div>
          </section>

          <div className="pt-6 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-10 px-5 items-center justify-center rounded-md text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors"
            >
              Open Dashboard
            </Link>
            <a
              href="mailto:demo@inferarc.dev"
              className="inline-flex h-10 px-5 items-center justify-center rounded-md text-sm font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Request Demo
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
