"use client";

import { useState } from "react";
import { X, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import type { GraphNode } from "@/lib/api";
import { resolveConflict } from "@/lib/api";

interface NodeSidebarProps {
  node: GraphNode | null;
  onClose: () => void;
  onResolved?: () => void;
}

export function NodeSidebar({ node, onClose, onResolved }: NodeSidebarProps) {
  const [resolving, setResolving] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [winningValue, setWinningValue] = useState("");
  const [winningSource, setWinningSource] = useState("");
  const [reason, setReason] = useState("");

  if (!node) return null;

  const handleResolve = async () => {
    if (!winningValue.trim() || !winningSource.trim()) return;
    setResolving(true);
    setResolveError(null);
    try {
      // Use the node label as the entity name, and try to pick a property from the node
      const property =
        (node.properties.relation as string) ||
        (node.properties.type as string) ||
        node.type;
      await resolveConflict({
        entity: node.label,
        property,
        winning_value: winningValue,
        winning_source: winningSource,
        reason: reason || undefined,
      });
      setResolved(true);
      onResolved?.();
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : "Resolution failed");
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="fixed right-0 top-14 bottom-0 w-96 bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 shadow-lg z-40 overflow-y-auto">
      <div className="p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1">
              {node.type}
            </p>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
              {node.label}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {node.has_conflict && !resolved && (
          <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle size={14} className="text-red-600 dark:text-red-400" />
              <span className="text-sm font-medium text-red-800 dark:text-red-300">Semantic Conflict</span>
            </div>
            <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed mb-3">
              This entity has conflicting data from different sources. Resolve by choosing the authoritative value below.
            </p>

            <div className="space-y-2">
              <input
                type="text"
                placeholder="Winning value (e.g. In Stock)"
                value={winningValue}
                onChange={(e) => setWinningValue(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-red-200 dark:border-red-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-red-400"
              />
              <input
                type="text"
                placeholder="Authoritative source (e.g. warehouse_log)"
                value={winningSource}
                onChange={(e) => setWinningSource(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-red-200 dark:border-red-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-red-400"
              />
              <input
                type="text"
                placeholder="Reason (optional)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-red-200 dark:border-red-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-red-400"
              />
              {resolveError && (
                <p className="text-xs text-red-600">{resolveError}</p>
              )}
              <button
                onClick={handleResolve}
                disabled={resolving || !winningValue.trim() || !winningSource.trim()}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
              >
                {resolving ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Resolving...
                  </>
                ) : (
                  "Resolve Conflict"
                )}
              </button>
            </div>
          </div>
        )}

        {resolved && (
          <div className="mb-6 p-3 rounded-md bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-green-800 dark:text-green-300">Conflict Resolved</span>
            </div>
            <p className="text-xs text-green-600 dark:text-green-400 mt-1">
              Authoritative value set to &quot;{winningValue}&quot; from {winningSource}.
            </p>
          </div>
        )}

        <div className="space-y-5">
          <section>
            <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
              Temporal Metadata
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500 dark:text-neutral-400">Valid at</span>
                <span className="text-neutral-900 dark:text-white font-mono text-xs">
                  {node.valid_at || "Not specified"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500 dark:text-neutral-400">Source</span>
                <span className="text-neutral-900 dark:text-white font-mono text-xs">
                  {node.source || "Unknown"}
                </span>
              </div>
            </div>
          </section>

          <div className="border-t border-neutral-100 dark:border-neutral-800" />

          <section>
            <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
              Properties
            </h3>
            <div className="space-y-2">
              {Object.entries(node.properties).length > 0 ? (
                Object.entries(node.properties).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-sm">
                    <span className="text-neutral-500 dark:text-neutral-400">{key}</span>
                    <span className="text-neutral-900 dark:text-white font-mono text-xs max-w-[200px] text-right truncate">
                      {String(value)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-neutral-400 dark:text-neutral-500">No additional properties</p>
              )}
            </div>
          </section>

          <div className="border-t border-neutral-100 dark:border-neutral-800" />

          <section>
            <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-2">
              Node ID
            </h3>
            <p className="text-xs font-mono text-neutral-400 dark:text-neutral-500 break-all">
              {node.id}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
