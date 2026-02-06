"use client";

import { useState } from "react";
import { FileText, Plus, Check, AlertTriangle } from "lucide-react";
import { ingestData, bulkIngest, type IngestResponse } from "@/lib/api";
import { useToast } from "@/components/Toast";
import { useRequireAuth } from "@/lib/useRequireAuth";

export default function IngestPage() {
  const { loading: authLoading, authenticated } = useRequireAuth();
  const [source, setSource] = useState("");
  const [content, setContent] = useState("");
  const [department, setDepartment] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<IngestResponse[]>([]);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkContent, setBulkContent] = useState("");
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!source.trim() || !content.trim()) return;

    setLoading(true);
    try {
      const res = await ingestData({
        source: source.trim(),
        content: content.trim(),
        metadata: {
          ...(department && { department }),
          ...(eventDate && { event_date: eventDate }),
        },
      });
      setResults((prev) => [res, ...prev]);
      setContent("");
      toast(
        res.conflicts_detected.length > 0
          ? `Ingested with ${res.conflicts_detected.length} conflict(s) detected`
          : "Document ingested successfully",
        res.conflicts_detected.length > 0 ? "error" : "success"
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Ingest failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkContent.trim()) return;

    setLoading(true);
    try {
      const blocks = bulkContent.split("---").map((b) => b.trim()).filter(Boolean);
      const documents = blocks.map((block) => {
        const lines = block.split("\n");
        let src = "document.txt";
        let dept = "";
        let evDate = "";
        const contentLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith("source:")) src = line.slice(7).trim();
          else if (line.startsWith("department:")) dept = line.slice(11).trim();
          else if (line.startsWith("event_date:")) evDate = line.slice(11).trim();
          else contentLines.push(line);
        }

        return {
          source: src,
          content: contentLines.join(" ").trim(),
          metadata: {
            ...(dept && { department: dept }),
            ...(evDate && { event_date: evDate }),
          },
        };
      });

      const res = await bulkIngest({ documents });
      for (const r of res.results) {
        setResults((prev) => [r, ...prev]);
      }
      toast(
        `Bulk ingested ${res.documents_processed} documents, ${res.total_conflicts} conflict(s)`,
        res.total_conflicts > 0 ? "error" : "success"
      );
      setBulkContent("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Bulk ingest failed", "error");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-900 dark:border-slate-600 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white mb-1">
            Knowledge Ingestion
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Feed documents and facts into the temporal knowledge graph. The system extracts entities, relationships, and checks for conflicts automatically.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setBulkMode(false)}
            className={`text-sm px-3 py-1.5 rounded-md transition-colors ${!bulkMode ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`}
          >
            Single Document
          </button>
          <button
            onClick={() => setBulkMode(true)}
            className={`text-sm px-3 py-1.5 rounded-md transition-colors ${bulkMode ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`}
          >
            Bulk Ingest
          </button>
        </div>

        {/* Single Document Form */}
        {!bulkMode && (
          <form onSubmit={handleSubmit} className="mb-8">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Source Document
                  </label>
                  <input
                    type="text"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="e.g. contract_v2.pdf"
                    className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-zinc-400/50 dark:focus:ring-zinc-500/40 transition-shadow"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400/50 dark:focus:ring-zinc-500/40 transition-shadow"
                  >
                    <option value="">Select department</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Sales">Sales</option>
                    <option value="Product">Product</option>
                    <option value="Logistics">Logistics</option>
                    <option value="Procurement">Procurement</option>
                    <option value="Finance">Finance</option>
                    <option value="HR">HR</option>
                    <option value="Quality">Quality</option>
                    <option value="Legal">Legal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Event Date
                </label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full sm:w-48 h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400/50 dark:focus:ring-zinc-500/40 transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Content
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste the document content or key facts here..."
                  rows={4}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-zinc-400/50 dark:focus:ring-zinc-500/40 transition-shadow resize-y"
                  required
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading || !source.trim() || !content.trim()}
                  className="h-10 px-5 rounded-md text-sm font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <Plus size={14} />
                  {loading ? "Ingesting..." : "Ingest Knowledge"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Bulk Ingest Form */}
        {bulkMode && (
          <form onSubmit={handleBulkSubmit} className="mb-8">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Bulk Documents (separate with ---)
                </label>
                <textarea
                  value={bulkContent}
                  onChange={(e) => setBulkContent(e.target.value)}
                  placeholder={"source: contract_v1.pdf\ndepartment: Legal\nevent_date: 2025-06-01\nVendor Acme delivery lead time is 14 days.\n---\nsource: memo_q2.pdf\ndepartment: Engineering\nevent_date: 2025-07-15\nFeature Beta status is Active for all users."}
                  rows={10}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-zinc-400/50 dark:focus:ring-zinc-500/40 transition-shadow resize-y font-mono"
                />
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Each block should start with metadata lines (source:, department:, event_date:) followed by the content. Separate documents with --- on its own line.
              </p>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading || !bulkContent.trim()}
                  className="h-10 px-5 rounded-md text-sm font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <Plus size={14} />
                  {loading ? "Ingesting..." : "Bulk Ingest"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Results */}
        {results.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-slate-900 dark:text-white mb-3">
              Ingestion Results ({results.length})
            </h2>
            <div className="space-y-3">
              {results.map((res, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                >
                  <div className="flex items-center gap-2 mb-3">
                    {res.conflicts_detected.length > 0 ? (
                      <AlertTriangle size={14} className="text-red-500" />
                    ) : (
                      <Check size={14} className="text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {res.status === "ingested" ? "Successfully ingested" : res.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-3">
                    <div>
                      <p className="text-xs text-slate-400 dark:text-slate-500">Entities</p>
                      <p className="text-lg font-semibold text-slate-900 dark:text-white">
                        {res.entities_extracted}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 dark:text-slate-500">Relationships</p>
                      <p className="text-lg font-semibold text-slate-900 dark:text-white">
                        {res.relationships_created}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 dark:text-slate-500">Conflicts</p>
                      <p className={`text-lg font-semibold ${
                        res.conflicts_detected.length > 0
                          ? "text-red-600 dark:text-red-400"
                          : "text-slate-900 dark:text-white"
                      }`}>
                        {res.conflicts_detected.length}
                      </p>
                    </div>
                  </div>

                  {res.triplets.length > 0 && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                      <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                        Extracted Triplets
                      </p>
                      <div className="space-y-1">
                        {res.triplets.map((t, j) => (
                          <div key={j} className="flex items-center gap-1.5 text-xs font-mono">
                            <span className="text-slate-900 dark:text-white">{t.subject}</span>
                            <span className="text-slate-400">--[{t.relation}]--&gt;</span>
                            <span className="text-slate-900 dark:text-white">{t.object}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {res.conflicts_detected.length > 0 && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-3">
                      <p className="text-xs font-medium uppercase tracking-wider text-red-500 dark:text-red-400 mb-2">
                        Conflicts Detected
                      </p>
                      {res.conflicts_detected.map((c, j) => (
                        <div key={j} className="p-2 rounded bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 mb-1">
                          <span className="font-medium">{String(c.entity || "Entity")}</span>
                          : {String(c.property || "")} changed from &quot;{String(c.old_value || "?")}&quot; to &quot;{String(c.new_value || "?")}&quot;
                          <span className="text-red-400 dark:text-red-500"> ({String(c.severity || "MEDIUM")})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length === 0 && (
          <div className="text-center py-12">
            <FileText size={32} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <p className="text-sm text-slate-400 dark:text-slate-500">
              No documents ingested yet. Fill out the form above to add knowledge to the graph.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
