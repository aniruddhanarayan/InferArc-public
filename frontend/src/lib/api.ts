import { createClient, getAccessToken, sessionReady } from "@/lib/supabase/client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

/**
 * Reads the Supabase session token directly from localStorage as a
 * last-resort fallback when the JS client hasn't populated its cache yet.
 */
function readTokenFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const ref = url.match(/https?:\/\/([^.]+)\./)?.[1] || "";
    if (!ref) return null;
    const raw = localStorage.getItem(`sb-${ref}-auth-token`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.access_token ?? null;
  } catch {
    return null;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  // Wait for Supabase to finish loading session from localStorage
  await sessionReady();

  // 1) Cached token from onAuthStateChange
  let token = getAccessToken();

  // 2) Fallback: getSession()
  if (!token) {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    token = session?.access_token ?? null;
  }

  // 3) Last resort: read directly from localStorage
  if (!token) {
    token = readTokenFromStorage();
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Diagnostic: visible in browser DevTools → Console
  console.log(
    `[Inferarc] authHeaders: token=${token ? `yes (${token.slice(0, 12)}...)` : "MISSING"}`,
    { cache: getAccessToken() ? "hit" : "miss", localStorage: readTokenFromStorage() ? "has session" : "empty" }
  );

  return headers;
}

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
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/reason`, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, depth }),
  });
  if (!res.ok) throw new Error(`Reason failed: ${res.statusText}`);
  return res.json();
}

export async function ingestData(data: IngestRequest): Promise<IngestResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/ingest`, {
    method: "POST",
    headers,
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
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/diff`, {
    method: "POST",
    headers,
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
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/seed`, { method: "POST", headers });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.message || body.detail || detail;
    } catch {}
    throw new Error(`Seed failed: ${detail}`);
  }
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
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/ingest/bulk`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Bulk ingest failed: ${res.statusText}`);
  return res.json();
}

export async function getStats(): Promise<StatsResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/stats`, { headers });
  if (!res.ok) throw new Error(`Stats failed: ${res.statusText}`);
  return res.json();
}

export async function exportGraphJSON(): Promise<{ nodes: unknown[]; edges: unknown[] }> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/export/graph`, { headers });
  if (!res.ok) throw new Error(`Export failed: ${res.statusText}`);
  return res.json();
}

export async function exportTimelineCSV(
  entityId: string,
  startDate: string,
  endDate: string
): Promise<string> {
  const headers = await authHeaders();
  const res = await fetch(
    `${API_BASE}/export/timeline?entity_id=${encodeURIComponent(entityId)}&start_date=${startDate}&end_date=${endDate}&format=csv`,
    { headers }
  );
  if (!res.ok) throw new Error(`Export failed: ${res.statusText}`);
  return res.text();
}

// ─── New API Functions ───────────────────────────────────────────────

export interface RecallResponse {
  query: string;
  memories: Record<string, unknown>[];
  context_summary: string;
  conflicts: Record<string, unknown>[];
  sources: string[];
}

export interface PredictResponse {
  entity_id: string;
  predictions: Record<string, unknown>[];
  graph_context: Record<string, unknown>[];
}

export interface ExplainResponse {
  question: string;
  explanation: string;
  evidence_chain: Record<string, unknown>[];
  confidence: number;
  sources: string[];
}

export interface EntityItem {
  name: string;
  type: string;
  entity_id: string;
  has_conflict: boolean;
  properties: Record<string, unknown>;
}

// Graph Management
export async function createEntity(data: {
  name: string;
  type?: string;
  properties?: Record<string, unknown>;
  source?: string;
}): Promise<Record<string, unknown>> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/entities`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Create entity failed: ${res.statusText}`);
  return res.json();
}

export async function listEntities(
  page: number = 1,
  limit: number = 50
): Promise<{ entities: EntityItem[]; total: number }> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/entities?page=${page}&limit=${limit}`, { headers });
  if (!res.ok) throw new Error(`List entities failed: ${res.statusText}`);
  return res.json();
}

export async function getEntity(
  entityId: string
): Promise<Record<string, unknown>> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/entities/${encodeURIComponent(entityId)}`, { headers });
  if (!res.ok) throw new Error(`Get entity failed: ${res.statusText}`);
  return res.json();
}

export async function createRelationship(data: {
  subject: string;
  relation: string;
  object: string;
  metadata?: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/relationships`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Create relationship failed: ${res.statusText}`);
  return res.json();
}

export async function createFact(data: {
  subject: string;
  predicate: string;
  object: string;
  source: string;
  valid_from?: string;
  valid_to?: string;
}): Promise<Record<string, unknown>> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/facts`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Create fact failed: ${res.statusText}`);
  return res.json();
}

// Memory Sync
export async function recall(query: string, limit: number = 10): Promise<RecallResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/recall`, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, limit, include_conflicts: true }),
  });
  if (!res.ok) throw new Error(`Recall failed: ${res.statusText}`);
  return res.json();
}

// Inference
export async function predict(
  entityId: string,
  question?: string
): Promise<PredictResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/predict`, {
    method: "POST",
    headers,
    body: JSON.stringify({ entity_id: entityId, question }),
  });
  if (!res.ok) throw new Error(`Predict failed: ${res.statusText}`);
  return res.json();
}

export async function explain(
  question: string,
  context?: string
): Promise<ExplainResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/explain`, {
    method: "POST",
    headers,
    body: JSON.stringify({ question, context }),
  });
  if (!res.ok) throw new Error(`Explain failed: ${res.statusText}`);
  return res.json();
}

// Conflict Resolution
export interface ResolveResponse {
  entity: string;
  property: string;
  resolved_value: string;
  resolved_source: string;
  status: string;
  conflicts_remaining: number;
}

export async function resolveConflict(data: {
  entity: string;
  property: string;
  winning_value: string;
  winning_source: string;
  reason?: string;
}): Promise<ResolveResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE}/resolve`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Resolve failed: ${res.statusText}`);
  return res.json();
}
