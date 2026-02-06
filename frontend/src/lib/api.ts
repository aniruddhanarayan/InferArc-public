const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  properties: Record<string, unknown>;
  has_conflict: boolean;
  conflict_details?: Record<string, unknown> | null;
  valid_at?: string | null;
  source?: string | null;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  properties: Record<string, unknown>;
}

export interface ReasonResponse {
  query: string;
  answer: string;
  confidence: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
  reasoning_path: string[];
  conflicts: Record<string, unknown>[];
}

export interface IngestRequest {
  source: string;
  content: string;
  metadata: Record<string, string>;
}

export interface IngestResponse {
  status: string;
  entities_extracted: number;
  relationships_created: number;
  conflicts_detected: Record<string, unknown>[];
  triplets: { subject: string; relation: string; object: string }[];
}

export interface StateChange {
  timestamp: string;
  property: string;
  old_value: string | null;
  new_value: string;
  source: string;
  has_conflict: boolean;
}

export interface DiffResponse {
  entity_id: string;
  entity_name: string;
  timeline: StateChange[];
  total_changes: number;
  conflicts_found: number;
}

export async function healthCheck() {
  const res = await fetch(`${API_BASE}/health`);
  return res.json();
}

export async function reason(query: string, depth: number = 2): Promise<ReasonResponse> {
  const res = await fetch(`${API_BASE}/reason`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, depth }),
  });
  if (!res.ok) throw new Error(`Reason failed: ${res.statusText}`);
  return res.json();
}

export async function ingestData(data: IngestRequest): Promise<IngestResponse> {
  const res = await fetch(`${API_BASE}/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Ingest failed: ${res.statusText}`);
  return res.json();
}

export async function diffEntity(
  entityId: string,
  startDate: string,
  endDate: string
): Promise<DiffResponse> {
  const res = await fetch(`${API_BASE}/diff`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      entity_id: entityId,
      start_date: startDate,
      end_date: endDate,
    }),
  });
  if (!res.ok) throw new Error(`Diff failed: ${res.statusText}`);
  return res.json();
}

export async function seedDemoData() {
  const res = await fetch(`${API_BASE}/seed`, { method: "POST" });
  if (!res.ok) throw new Error(`Seed failed: ${res.statusText}`);
  return res.json();
}

export interface BulkIngestResponse {
  status: string;
  documents_processed: number;
  total_entities: number;
  total_relationships: number;
  total_conflicts: number;
  results: IngestResponse[];
}

export interface StatsResponse {
  entity_count: number;
  relationship_count: number;
  conflict_count: number;
  department_breakdown: Record<string, number>;
}

export async function bulkIngest(data: { documents: IngestRequest[] }): Promise<BulkIngestResponse> {
  const res = await fetch(`${API_BASE}/ingest/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Bulk ingest failed: ${res.statusText}`);
  return res.json();
}

export async function getStats(): Promise<StatsResponse> {
  const res = await fetch(`${API_BASE}/stats`);
  if (!res.ok) throw new Error(`Stats failed: ${res.statusText}`);
  return res.json();
}

export async function exportGraphJSON(): Promise<{ nodes: unknown[]; edges: unknown[] }> {
  const res = await fetch(`${API_BASE}/export/graph`);
  if (!res.ok) throw new Error(`Export failed: ${res.statusText}`);
  return res.json();
}

export async function exportTimelineCSV(
  entityId: string,
  startDate: string,
  endDate: string
): Promise<string> {
  const res = await fetch(
    `${API_BASE}/export/timeline?entity_id=${encodeURIComponent(entityId)}&start_date=${startDate}&end_date=${endDate}&format=csv`
  );
  if (!res.ok) throw new Error(`Export failed: ${res.statusText}`);
  return res.text();
}
