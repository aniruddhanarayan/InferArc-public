"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

const typeStyles: Record<string, { bg: string; border: string; text: string }> = {
  Entity: {
    bg: "bg-neutral-800 dark:bg-neutral-100",
    border: "border-neutral-600 dark:border-neutral-300",
    text: "text-white dark:text-neutral-900",
  },
  Attribute: {
    bg: "bg-blue-50 dark:bg-blue-950",
    border: "border-blue-200 dark:border-blue-800",
    text: "text-blue-900 dark:text-blue-100",
  },
  Episode: {
    bg: "bg-amber-50 dark:bg-amber-950",
    border: "border-amber-200 dark:border-amber-800",
    text: "text-amber-900 dark:text-amber-100",
  },
  Fact: {
    bg: "bg-emerald-50 dark:bg-emerald-950",
    border: "border-emerald-200 dark:border-emerald-800",
    text: "text-emerald-900 dark:text-emerald-100",
  },
};

function GraphNodeComponent({ data }: NodeProps) {
  const nodeData = data as {
    label: string;
    type: string;
    has_conflict: boolean;
    valid_at?: string;
    source?: string;
  };

  const style = typeStyles[nodeData.type] || typeStyles.Entity;

  return (
    <div className={`relative px-4 py-2.5 rounded-lg border ${style.bg} ${style.border} ${style.text} min-w-[120px] shadow-sm`}>
      <Handle type="target" position={Position.Top} className="!bg-neutral-400 !w-2 !h-2 !border-0" />

      {nodeData.has_conflict && (
        <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-white dark:border-neutral-900" title="Semantic conflict detected" />
      )}

      <div className="text-xs font-medium uppercase tracking-wider opacity-60 mb-0.5">
        {nodeData.type}
      </div>
      <div className="text-sm font-semibold leading-tight">
        {nodeData.label}
      </div>
      {nodeData.valid_at && (
        <div className="text-xs opacity-50 mt-1">{nodeData.valid_at}</div>
      )}

      <Handle type="source" position={Position.Bottom} className="!bg-neutral-400 !w-2 !h-2 !border-0" />
    </div>
  );
}

export default memo(GraphNodeComponent);
