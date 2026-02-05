"use client";

import { useState, useCallback, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Search, Database, AlertTriangle, ArrowRight } from "lucide-react";
import { reason, seedDemoData, type GraphNode as APINode } from "@/lib/api";
import GraphNodeComponent from "@/components/GraphNode";
import { NodeSidebar } from "@/components/NodeSidebar";

function layoutNodes(apiNodes: APINode[]): Node[] {
  const cols = Math.ceil(Math.sqrt(apiNodes.length));
  return apiNodes.map((n, i) => ({
    id: n.id,
    type: "graphNode",
    position: {
      x: (i % cols) * 250 + Math.random() * 30,
      y: Math.floor(i / cols) * 150 + Math.random() * 20,
    },
    data: {
      label: n.label,
      type: n.type,
      has_conflict: n.has_conflict,
      valid_at: n.valid_at,
      source: n.source,
    },
  }));
}

export default function DashboardPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [answer, setAnswer] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [reasoningPath, setReasoningPath] = useState<string[]>([]);
  const [conflicts, setConflicts] = useState<Record<string, unknown>[]>([]);
  const [apiNodes, setApiNodes] = useState<APINode[]>([]);
  const [selectedNode, setSelectedNode] = useState<APINode | null>(null);
  const [seeded, setSeeded] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([] as Node[]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([] as Edge[]);

  const nodeTypes = useMemo(() => ({ graphNode: GraphNodeComponent }), []);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSelectedNode(null);
    try {
      const res = await reason(query, 2);
      setAnswer(res.answer);
      setConfidence(res.confidence);
      setReasoningPath(res.reasoning_path);
      setConflicts(res.conflicts);
      setApiNodes(res.nodes);

      const flowNodes = layoutNodes(res.nodes);
      const flowEdges: Edge[] = res.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        type: "default",
        style: { stroke: "#94a3b8" },
        labelStyle: { fontSize: 11, fill: "#64748b" },
      }));

      setNodes(flowNodes);
      setEdges(flowEdges);
    } catch (err) {
      setAnswer(`Error: ${err instanceof Error ? err.message : "Request failed"}`);
    } finally {
      setLoading(false);
    }
  }, [query, setNodes, setEdges]);

  const handleSeed = useCallback(async () => {
    setSeeding(true);
    try {
      await seedDemoData();
      setSeeded(true);
    } catch (err) {
      console.error("Seed failed:", err);
    } finally {
      setSeeding(false);
    }
  }, []);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const apiNode = apiNodes.find((n) => n.id === node.id);
      setSelectedNode(apiNode || null);
    },
    [apiNodes]
  );

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white mb-1">
            Reasoning Dashboard
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Query your knowledge graph and trace reasoning paths across entities.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Ask a question... e.g. 'Feature Alpha status'"
              className="w-full h-10 pl-9 pr-4 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600 transition-shadow"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="h-10 px-5 rounded-md text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Reasoning..." : "Reason"}
          </button>
          <button
            onClick={handleSeed}
            disabled={seeding || seeded}
            className="h-10 px-4 rounded-md text-sm font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <Database size={14} />
            {seeded ? "Seeded" : seeding ? "Seeding..." : "Seed Demo Data"}
          </button>
        </div>

        {/* Answer Section */}
        {answer && (
          <div className="mb-6 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-sm font-medium text-neutral-900 dark:text-white">Answer</h3>
              <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                confidence > 0.7
                  ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                  : confidence > 0.3
                  ? "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300"
                  : "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300"
              }`}>
                {(confidence * 100).toFixed(0)}% confidence
              </span>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">{answer}</p>
          </div>
        )}

        {/* Conflicts Banner */}
        {conflicts.length > 0 && (
          <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-600 dark:text-red-400 shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">
              {conflicts.length} semantic conflict{conflicts.length > 1 ? "s" : ""} detected. Review flagged nodes in the graph.
            </p>
          </div>
        )}

        {/* Graph Canvas */}
        <div className="h-[500px] rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden mb-6">
          {nodes.length > 0 ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={onNodeClick}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.3 }}
              className="[&_.react-flow__attribution]:hidden"
            >
              <Background color="#e5e7eb" gap={20} className="dark:!bg-neutral-900 [&>pattern>*]:!stroke-neutral-800" />
              <Controls className="[&>button]:!bg-white [&>button]:dark:!bg-neutral-800 [&>button]:!border-neutral-200 [&>button]:dark:!border-neutral-700 [&>button]:!text-neutral-600 [&>button]:dark:!text-neutral-300" />
            </ReactFlow>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mx-auto mb-3 text-neutral-300 dark:text-neutral-600">
                  <circle cx="16" cy="14" r="5" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="34" cy="14" r="5" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="24" cy="36" r="5" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="19" y1="18" x2="22" y2="32" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="31" y1="18" x2="26" y2="32" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="21" y1="14" x2="29" y2="14" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                </svg>
                <p className="text-sm text-neutral-400 dark:text-neutral-500">
                  Seed demo data, then enter a query to visualize the knowledge graph.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Reasoning Path */}
        {reasoningPath.length > 0 && (
          <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-3">Reasoning Path</h3>
            <div className="space-y-1.5">
              {reasoningPath.map((step, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <ArrowRight size={12} className="mt-1 text-neutral-400 shrink-0" />
                  <span className={`font-mono text-xs leading-relaxed ${
                    step.includes("WARNING") || step.includes("Conflict")
                      ? "text-red-600 dark:text-red-400"
                      : "text-neutral-600 dark:text-neutral-300"
                  }`}>
                    {step}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Node Sidebar */}
      <NodeSidebar node={selectedNode} onClose={() => setSelectedNode(null)} />
    </div>
  );
}
