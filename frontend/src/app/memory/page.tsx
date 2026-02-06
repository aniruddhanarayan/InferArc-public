"use client";

import { useState, useCallback } from "react";
import { Search, AlertTriangle, FileText, Clock, ExternalLink } from "lucide-react";
import { recall, type RecallResponse } from "@/lib/api";
import { useToast } from "@/components/Toast";
import { useRequireAuth } from "@/lib/useRequireAuth";

interface MemoryItem {
  subject: string;
  relation: string;
  object: string;
  source: string;
  event_time: string;
  has_conflict: boolean;
}

export default function MemoryPage() {
  const { loading: authLoading, authenticated } = useRequireAuth();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecallResponse | null>(null);
  const { toast } = useToast();

  const handleRecall = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await recall(query);
      setResult(res);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Recall failed", "error");
    } finally {
      setLoading(false);
    }
  }, [query, toast]);

  if (authLoading || !authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <div className="w-5 h-5 border-2 border-neutral-300 border-t-neutral-900 dark:border-neutral-600 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white mb-1">
            Memory
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Search your knowledge graph for relevant context. Recall memories, detect conflicts, and trace provenance.
          </p>
        </div>

        {/* Search */}
        <div className="flex gap-3 mb-8">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRecall()}
              placeholder="What do you want to recall? e.g. 'Smart Thermostat delivery details'"
              className="w-full h-10 pl-9 pr-4 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600 transition-shadow"
            />
          </div>
          <button
            onClick={handleRecall}
            disabled={loading || !query.trim()}
            className="h-10 px-5 rounded-md text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Searching..." : "Recall"}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="mb-6 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 animate-pulse">
            <div className="h-4 bg-neutral-200 dark:bg-neutral-700 rounded w-1/3 mb-3" />
            <div className="h-3 bg-neutral-100 dark:bg-neutral-800 rounded w-full mb-2" />
            <div className="h-3 bg-neutral-100 dark:bg-neutral-800 rounded w-2/3" />
          </div>
        )}

        {result && !loading && (
          <>
            {/* Context Summary */}
            <div className="mb-6 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-2">
                Context Summary
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {result.context_summary}
              </p>
            </div>

            {/* Conflicts */}
            {result.conflicts.length > 0 && (
              <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 flex items-start gap-2">
                <AlertTriangle size={16} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-300 mb-1">
                    {result.conflicts.length} Conflict{result.conflicts.length > 1 ? "s" : ""} Detected
                  </p>
                  {result.conflicts.map((c, i) => {
                    const conflict = c as { message?: string; entity?: string };
                    return (
                      <p key={i} className="text-xs text-red-600 dark:text-red-400">
                        {conflict.message || conflict.entity || "Unknown conflict"}
                      </p>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Memory Cards */}
            <div className="space-y-3 mb-6">
              <h3 className="text-sm font-medium text-neutral-900 dark:text-white">
                Memories ({result.memories.length})
              </h3>
              {result.memories.length === 0 ? (
                <p className="text-sm text-neutral-400 dark:text-neutral-500">
                  No memories found. Try ingesting data first.
                </p>
              ) : (
                result.memories.map((memory, i) => {
                  const m = memory as unknown as MemoryItem;
                  return (
                    <div
                      key={i}
                      className={`p-4 rounded-lg border bg-white dark:bg-neutral-900 transition-colors ${
                        m.has_conflict
                          ? "border-red-200 dark:border-red-800"
                          : "border-neutral-200 dark:border-neutral-800"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-neutral-900 dark:text-white">
                              {m.subject}
                            </span>
                            <span className="text-xs px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 font-mono">
                              {m.relation}
                            </span>
                            <span className="text-sm text-neutral-600 dark:text-neutral-300">
                              {m.object}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-neutral-400 dark:text-neutral-500">
                            {m.source ? (
                              <span className="flex items-center gap-1">
                                <FileText size={10} />
                                {m.source}
                              </span>
                            ) : null}
                            {m.event_time ? (
                              <span className="flex items-center gap-1">
                                <Clock size={10} />
                                {m.event_time}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        {m.has_conflict ? (
                          <span className="shrink-0 text-xs px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 font-medium">
                            Conflict
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sources */}
            {result.sources.length > 0 && (
              <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-2">
                  Sources ({result.sources.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.sources.map((source, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                    >
                      <ExternalLink size={10} />
                      {source}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Empty State */}
        {!result && !loading && (
          <div className="text-center py-20">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mx-auto mb-3 text-neutral-300 dark:text-neutral-600">
              <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="24" cy="18" r="4" stroke="currentColor" strokeWidth="1.5" />
              <path d="M16 34c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <p className="text-sm text-neutral-400 dark:text-neutral-500 max-w-sm mx-auto">
              Search your knowledge graph to recall relevant context. Memories are retrieved from your ingested data with temporal scoring and conflict detection.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
