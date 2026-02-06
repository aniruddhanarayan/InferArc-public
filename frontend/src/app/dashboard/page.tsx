"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import {
  ReactFlow,
  Background,
  Panel,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Search, Database, AlertTriangle, ArrowRight, Download, Upload, Maximize2, Lock, Unlock, ZoomIn, ZoomOut, CheckCircle2, Sparkles, MessageCircleQuestion } from "lucide-react";
import { reason, seedDemoData, getStats, exportGraphJSON, bulkIngest, predict, explain, type IngestRequest, type GraphNode as APINode, type StatsResponse, type PredictResponse, type ExplainResponse } from "@/lib/api";
import GraphNodeComponent from "@/components/GraphNode";
import { NodeSidebar } from "@/components/NodeSidebar";
import { useToast } from "@/components/Toast";
import { useRequireAuth } from "@/lib/useRequireAuth";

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

function GraphControls({ locked, onToggleLock }: { locked: boolean; onToggleLock: () => void }) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();

  const btnClass =
    "w-7 h-7 flex items-center justify-center rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors";

  return (
    <Panel position="bottom-left" className="flex flex-col gap-1 m-2!">
      <button className={btnClass} onClick={() => zoomIn({ duration: 200 })} title="Zoom in">
        <ZoomIn size={14} />
      </button>
      <button className={btnClass} onClick={() => zoomOut({ duration: 200 })} title="Zoom out">
        <ZoomOut size={14} />
      </button>
      <button className={btnClass} onClick={() => fitView({ padding: 0.3, duration: 300 })} title="Fit view">
        <Maximize2 size={14} />
      </button>
      <button
        className={btnClass}
        onClick={onToggleLock}
        title={locked ? "Unlock nodes" : "Lock nodes"}
      >
        {locked ? <Lock size={14} /> : <Unlock size={14} />}
      </button>
    </Panel>
  );
}

export default function DashboardPage() {
  const { loading: authLoading, authenticated } = useRequireAuth();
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
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [filterType, setFilterType] = useState("all");
  const [filterConflict, setFilterConflict] = useState(false);
  const [locked, setLocked] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadDone, setUploadDone] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [predictResult, setPredictResult] = useState<PredictResponse | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [explainResult, setExplainResult] = useState<ExplainResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([] as Node[]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([] as Edge[]);

  const nodeTypes = useMemo(() => ({ graphNode: GraphNodeComponent }), []);

  useEffect(() => {
    if (authenticated) {
      getStats().then(setStats).catch(() => {});
    }
  }, [authenticated]);

  const filteredNodes = useMemo(() => {
    return nodes.filter((n) => {
      const data = n.data as { type?: string; has_conflict?: boolean };
      if (filterType !== "all" && data.type !== filterType) return false;
      if (filterConflict && !data.has_conflict) return false;
      return true;
    });
  }, [nodes, filterType, filterConflict]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);

  const filteredEdges = useMemo(() => {
    return edges.filter((e) => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target));
  }, [edges, filteredNodeIds]);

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
      getStats().then(setStats).catch(() => {});
    } catch (err) {
      toast(err instanceof Error ? err.message : "Request failed", "error");
    } finally {
      setLoading(false);
    }
  }, [query, setNodes, setEdges, toast]);

  const handleSeed = useCallback(async () => {
    setSeeding(true);
    try {
      await seedDemoData();
      setSeeded(true);
      toast("Demo data seeded successfully", "success");
      getStats().then(setStats).catch(() => {});
    } catch (err) {
      toast(err instanceof Error ? err.message : "Seed failed", "error");
    } finally {
      setSeeding(false);
    }
  }, [toast]);

  const handleExportGraph = useCallback(async () => {
    try {
      const data = await exportGraphJSON();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "inferarc-export.json";
      a.click();
      URL.revokeObjectURL(url);
      toast("Graph exported as JSON", "success");
    } catch {
      toast("Export failed", "error");
    }
  }, [toast]);

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setUploading(true);
      setUploadProgress("Parsing file...");

      try {
        const text = await file.text();
        const fileName = file.name;
        let documents: IngestRequest[] = [];

        if (fileName.endsWith(".csv")) {
          const lines = text.split("\n").filter((l) => l.trim());
          if (lines.length < 2) throw new Error("CSV must have a header row and at least one data row");

          const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ""));
          const contentCol = headers.findIndex((h) => ["content", "text", "description", "document"].includes(h));
          const sourceCol = headers.findIndex((h) => ["source", "file", "filename", "document_name"].includes(h));
          const deptCol = headers.findIndex((h) => ["department", "dept", "team"].includes(h));
          const dateCol = headers.findIndex((h) => ["event_date", "date", "timestamp", "event_time"].includes(h));

          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
            if (cols.every((c) => !c)) continue;

            const content = contentCol >= 0
              ? cols[contentCol]
              : headers.map((h, j) => `${h}: ${cols[j] || ""}`).join(". ");

            const metadata: Record<string, string> = {};
            if (deptCol >= 0 && cols[deptCol]) metadata.department = cols[deptCol];
            if (dateCol >= 0 && cols[dateCol]) metadata.event_date = cols[dateCol];

            documents.push({
              source: sourceCol >= 0 && cols[sourceCol] ? cols[sourceCol] : fileName,
              content,
              metadata,
            });
          }
        } else {
          const lines = text.split("\n").filter((l) => l.trim());
          documents = lines.map((line) => ({
            source: fileName,
            content: line.trim(),
            metadata: {},
          }));
        }

        if (documents.length === 0) throw new Error("No documents found in file");

        // Chunk into batches of 50 and upload sequentially with progress
        const CHUNK = 50;
        let totalRels = 0;
        let totalConflicts = 0;
        let totalDocs = 0;

        for (let i = 0; i < documents.length; i += CHUNK) {
          const chunk = documents.slice(i, i + CHUNK);
          setUploadProgress(`Ingesting ${Math.min(i + CHUNK, documents.length)} / ${documents.length} docs...`);
          const res = await bulkIngest({ documents: chunk });
          totalDocs += res.documents_processed;
          totalRels += res.total_relationships;
          totalConflicts += res.total_conflicts;
        }

        toast(
          `Uploaded ${totalDocs} docs — ${totalRels} relationships, ${totalConflicts} conflicts`,
          totalConflicts > 0 ? "info" : "success"
        );
        // Refresh stats immediately after upload
        const freshStats = await getStats().catch(() => null);
        if (freshStats) setStats(freshStats);

        // Show "Done" state briefly on the button
        setUploading(false);
        setUploadProgress("");
        setUploadDone(true);
        setTimeout(() => setUploadDone(false), 3000);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Upload failed", "error");
        setUploading(false);
        setUploadProgress("");
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [toast]
  );

  const handlePredict = useCallback(async () => {
    if (!selectedNode) {
      toast("Select a node first to predict", "info");
      return;
    }
    setPredicting(true);
    setPredictResult(null);
    try {
      const res = await predict(selectedNode.label, query || undefined);
      setPredictResult(res);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Predict failed", "error");
    } finally {
      setPredicting(false);
    }
  }, [selectedNode, query, toast]);

  const handleExplain = useCallback(async () => {
    if (!answer) {
      toast("Run a query first to explain", "info");
      return;
    }
    setExplaining(true);
    setExplainResult(null);
    try {
      const res = await explain(query, answer);
      setExplainResult(res);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Explain failed", "error");
    } finally {
      setExplaining(false);
    }
  }, [query, answer, toast]);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const apiNode = apiNodes.find((n) => n.id === node.id);
      setSelectedNode(apiNode || null);
    },
    [apiNodes]
  );

  if (authLoading || !authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <div className="w-5 h-5 border-2 border-neutral-300 border-t-neutral-900 dark:border-neutral-600 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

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

        {/* Stats Bar */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <p className="text-xs text-neutral-400 dark:text-neutral-500">Entities</p>
              <p className="text-xl font-semibold text-neutral-900 dark:text-white">{stats.entity_count}</p>
            </div>
            <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <p className="text-xs text-neutral-400 dark:text-neutral-500">Relationships</p>
              <p className="text-xl font-semibold text-neutral-900 dark:text-white">{stats.relationship_count}</p>
            </div>
            <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <p className="text-xs text-neutral-400 dark:text-neutral-500">Total Conflicts</p>
              <p className={`text-xl font-semibold ${stats.conflict_count > 0 ? "text-red-600 dark:text-red-400" : "text-neutral-900 dark:text-white"}`}>
                {stats.conflict_count}
              </p>
            </div>
            <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <p className="text-xs text-neutral-400 dark:text-neutral-500">Departments</p>
              <p className="text-xl font-semibold text-neutral-900 dark:text-white">
                {Object.keys(stats.department_breakdown).length}
              </p>
            </div>
          </div>
        )}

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
            onClick={handlePredict}
            disabled={predicting || !selectedNode}
            className="h-10 px-4 rounded-md text-sm font-medium border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            title={selectedNode ? `Predict: ${selectedNode.label}` : "Select a node first"}
          >
            <Sparkles size={14} />
            {predicting ? "Predicting..." : "Predict"}
          </button>
          <button
            onClick={handleExplain}
            disabled={explaining || !answer}
            className="h-10 px-4 rounded-md text-sm font-medium border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            title={answer ? "Explain reasoning" : "Run a query first"}
          >
            <MessageCircleQuestion size={14} />
            {explaining ? "Explaining..." : "Explain"}
          </button>
          <button
            onClick={handleSeed}
            disabled={seeding || seeded}
            className="h-10 px-4 rounded-md text-sm font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            <Database size={14} />
            {seeded ? "Seeded" : seeding ? "Seeding..." : "Seed Demo Data"}
          </button>
          <button
            onClick={handleExportGraph}
            className="h-10 px-4 rounded-md text-sm font-medium border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors flex items-center gap-2"
          >
            <Download size={14} />
            Export JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,.tsv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className={`h-10 px-4 rounded-md text-sm font-medium border transition-colors flex items-center gap-2 ${
              uploadDone
                ? "border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30"
                : "border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
            }`}
          >
            {uploadDone ? (
              <><CheckCircle2 size={14} /> Upload Complete</>
            ) : uploading ? (
              <><Upload size={14} className="animate-pulse" /> {uploadProgress || "Uploading..."}</>
            ) : (
              <><Upload size={14} /> Upload Dataset</>
            )}
          </button>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="mb-6 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 animate-pulse">
            <div className="h-4 bg-neutral-200 dark:bg-neutral-700 rounded w-1/4 mb-3" />
            <div className="h-3 bg-neutral-100 dark:bg-neutral-800 rounded w-3/4 mb-2" />
            <div className="h-3 bg-neutral-100 dark:bg-neutral-800 rounded w-1/2" />
          </div>
        )}

        {/* Answer Section */}
        {answer && !loading && (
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

        {/* Predict Result */}
        {predictResult && !predicting && (
          <div className="mb-6 p-4 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/20">
            <h3 className="text-sm font-medium text-indigo-900 dark:text-indigo-200 mb-2 flex items-center gap-2">
              <Sparkles size={14} />
              Predictions for {predictResult.entity_id}
            </h3>
            <div className="space-y-2">
              {predictResult.predictions.map((p, i) => (
                <div key={i} className="text-sm text-indigo-800 dark:text-indigo-300">
                  <p className="leading-relaxed">{(p as Record<string, unknown>).prediction as string}</p>
                  {(p as Record<string, unknown>).confidence != null && (
                    <span className="text-xs font-mono text-indigo-500 dark:text-indigo-400">
                      confidence: {((p as Record<string, unknown>).confidence as number * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Explain Result */}
        {explainResult && !explaining && (
          <div className="mb-6 p-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-sm font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <MessageCircleQuestion size={14} />
                Explanation
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                {(explainResult.confidence * 100).toFixed(0)}% confidence
              </span>
            </div>
            <pre className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed whitespace-pre-wrap font-sans">
              {explainResult.explanation}
            </pre>
            {explainResult.sources.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {explainResult.sources.map((s, i) => (
                  <span key={i} className="text-xs px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Conflicts Banner — query-specific */}
        {conflicts.length > 0 && (
          <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-600 dark:text-red-400 shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">
              {conflicts.length} conflict{conflicts.length > 1 ? "s" : ""} related to this query{stats && stats.conflict_count > conflicts.length ? ` (${stats.conflict_count} total in graph)` : ""}. Review flagged nodes.
            </p>
          </div>
        )}

        {/* Graph Filters */}
        {nodes.length > 0 && (
          <div className="flex items-center gap-3 mb-3">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
            >
              <option value="all">All types</option>
              <option value="Entity">Entity</option>
              <option value="Attribute">Attribute</option>
              <option value="Episode">Episode</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 cursor-pointer">
              <input
                type="checkbox"
                checked={filterConflict}
                onChange={(e) => setFilterConflict(e.target.checked)}
                className="rounded border-neutral-300 dark:border-neutral-600"
              />
              Conflicts only
            </label>
            <span className="text-xs text-neutral-400 dark:text-neutral-500 ml-auto">
              Showing {filteredNodes.length} of {nodes.length} nodes
            </span>
          </div>
        )}

        {/* Graph Canvas */}
        <div className="h-[500px] rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden mb-6">
          {filteredNodes.length > 0 ? (
            <ReactFlow
              nodes={filteredNodes}
              edges={filteredEdges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={onNodeClick}
              nodeTypes={nodeTypes}
              nodesDraggable={!locked}
              nodesConnectable={!locked}
              fitView
              fitViewOptions={{ padding: 0.3 }}
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#e5e7eb" gap={20} className="dark:!bg-neutral-900 [&>pattern>*]:!stroke-neutral-800" />
              <GraphControls locked={locked} onToggleLock={() => setLocked((v) => !v)} />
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
                      : step.includes("LangGraph")
                      ? "text-indigo-600 dark:text-indigo-400"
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

