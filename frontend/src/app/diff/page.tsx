"use client";

import { useState } from "react";
import { Clock, ArrowRight, AlertTriangle } from "lucide-react";
import { diffEntity, type DiffResponse } from "@/lib/api";

export default function DiffPage() {
  const [entityId, setEntityId] = useState("");
  const [startDate, setStartDate] = useState("2025-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiffResponse | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityId.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await diffEntity(entityId.trim(), startDate, endDate);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch diff");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white mb-1">
            Temporal Diff
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Track how an entity&apos;s properties have changed over time. Identify when conflicts were introduced and from which sources.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                  Entity Name or ID
                </label>
                <input
                  type="text"
                  value={entityId}
                  onChange={(e) => setEntityId(e.target.value)}
                  placeholder="e.g. Supplier Nexus"
                  className="w-full h-10 px-3 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600 transition-shadow"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600 transition-shadow"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600 transition-shadow"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !entityId.trim()}
                className="h-10 px-5 rounded-md text-sm font-medium bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Loading..." : "View Timeline"}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {result && (
          <div>
            {/* Summary */}
            <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 mb-6">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-1">
                {result.entity_name}
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
                {result.total_changes} state change{result.total_changes !== 1 ? "s" : ""} recorded
                {result.conflicts_found > 0 && (
                  <span className="text-red-600 dark:text-red-400">
                    {" "} with {result.conflicts_found} conflict{result.conflicts_found !== 1 ? "s" : ""}
                  </span>
                )}
              </p>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 rounded-md bg-neutral-50 dark:bg-neutral-800">
                  <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-0.5">Total Changes</p>
                  <p className="text-xl font-semibold text-neutral-900 dark:text-white">{result.total_changes}</p>
                </div>
                <div className="p-3 rounded-md bg-neutral-50 dark:bg-neutral-800">
                  <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-0.5">Date Range</p>
                  <p className="text-xs font-mono text-neutral-900 dark:text-white mt-1">{startDate} to {endDate}</p>
                </div>
                <div className={`p-3 rounded-md ${result.conflicts_found > 0 ? "bg-red-50 dark:bg-red-950/30" : "bg-neutral-50 dark:bg-neutral-800"}`}>
                  <p className="text-xs text-neutral-400 dark:text-neutral-500 mb-0.5">Conflicts</p>
                  <p className={`text-xl font-semibold ${result.conflicts_found > 0 ? "text-red-600 dark:text-red-400" : "text-neutral-900 dark:text-white"}`}>
                    {result.conflicts_found}
                  </p>
                </div>
              </div>
            </div>

            {/* Timeline */}
            {result.timeline.length > 0 ? (
              <div className="space-y-0">
                <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-4">State Change Timeline</h3>
                <div className="relative">
                  <div className="absolute left-[19px] top-0 bottom-0 w-px bg-neutral-200 dark:bg-neutral-700" />
                  <div className="space-y-4">
                    {result.timeline.map((change, i) => (
                      <div key={i} className="relative flex gap-4">
                        <div className={`relative z-10 mt-1 w-[10px] h-[10px] rounded-full border-2 shrink-0 ml-[15px] ${
                          change.has_conflict
                            ? "bg-red-500 border-red-300 dark:border-red-700"
                            : "bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600"
                        }`} />
                        <div className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
                                {change.timestamp}
                              </span>
                              {change.has_conflict && (
                                <span className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                                  <AlertTriangle size={10} />
                                  Conflict
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-neutral-400 dark:text-neutral-500">
                              {change.source}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium text-neutral-900 dark:text-white">{change.property}</span>
                            {change.old_value && (
                              <>
                                <span className="text-neutral-400 line-through text-xs">{change.old_value}</span>
                                <ArrowRight size={12} className="text-neutral-400" />
                              </>
                            )}
                            <span className="text-neutral-900 dark:text-white font-mono text-xs">{change.new_value}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Clock size={24} className="mx-auto mb-2 text-neutral-300 dark:text-neutral-600" />
                <p className="text-sm text-neutral-400 dark:text-neutral-500">
                  No state changes found for this entity in the given date range.
                </p>
              </div>
            )}
          </div>
        )}

        {!result && !error && (
          <div className="text-center py-12">
            <Clock size={32} className="mx-auto mb-3 text-neutral-300 dark:text-neutral-600" />
            <p className="text-sm text-neutral-400 dark:text-neutral-500">
              Enter an entity name and date range to view its temporal history.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
