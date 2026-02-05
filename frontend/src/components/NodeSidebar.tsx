"use client";

import { X, AlertTriangle } from "lucide-react";
import type { GraphNode } from "@/lib/api";

interface NodeSidebarProps {
  node: GraphNode | null;
  onClose: () => void;
}

export function NodeSidebar({ node, onClose }: NodeSidebarProps) {
  if (!node) return null;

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

        {node.has_conflict && (
          <div className="mb-6 p-3 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle size={14} className="text-red-600 dark:text-red-400" />
              <span className="text-sm font-medium text-red-800 dark:text-red-300">Semantic Conflict</span>
            </div>
            <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
              This entity has conflicting data from different sources. Review the temporal history to resolve.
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
