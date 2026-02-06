from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class IngestRequest(BaseModel):
    source: str = Field(..., description="Origin document or system identifier")
    content: str = Field(..., description="Raw text content to extract knowledge from")
    metadata: dict = Field(default_factory=dict, description="Additional metadata like department, event_date")


class IngestResponse(BaseModel):
    status: str
    entities_extracted: int
    relationships_created: int
    conflicts_detected: list[dict] = []
    triplets: list[dict] = []


class ReasonRequest(BaseModel):
    query: str = Field(..., description="Natural language query to reason over")
    depth: int = Field(default=2, ge=1, le=5, description="Number of hops for graph traversal")


class GraphNode(BaseModel):
    id: str
    label: str
    type: str  # Entity, Fact, Episode, Attribute
    properties: dict = {}
    has_conflict: bool = False
    conflict_details: Optional[dict] = None
    valid_at: Optional[str] = None
    source: Optional[str] = None


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    label: str
    properties: dict = {}


class ReasonResponse(BaseModel):
    query: str
    answer: str
    confidence: float = 0.0
    nodes: list[GraphNode] = []
    edges: list[GraphEdge] = []
    reasoning_path: list[str] = []
    conflicts: list[dict] = []


class DiffRequest(BaseModel):
    entity_id: str = Field(..., description="Entity to track changes for")
    start_date: str = Field(..., description="Start of time range (YYYY-MM-DD)")
    end_date: str = Field(..., description="End of time range (YYYY-MM-DD)")


class StateChange(BaseModel):
    timestamp: str
    property: str
    old_value: Optional[str] = None
    new_value: str
    source: str
    has_conflict: bool = False


class DiffResponse(BaseModel):
    entity_id: str
    entity_name: str
    timeline: list[StateChange] = []
    total_changes: int = 0
    conflicts_found: int = 0


class BulkIngestRequest(BaseModel):
    documents: list[IngestRequest] = Field(..., description="List of documents to ingest")


class BulkIngestResponse(BaseModel):
    status: str
    documents_processed: int
    total_entities: int
    total_relationships: int
    total_conflicts: int
    results: list[IngestResponse]


class StatsResponse(BaseModel):
    entity_count: int = 0
    relationship_count: int = 0
    conflict_count: int = 0
    department_breakdown: dict = {}


class WebhookRegister(BaseModel):
    url: str = Field(..., description="URL to POST conflict alerts to")
    events: list[str] = Field(default=["conflict_detected"], description="Event types")


class WebhookResponse(BaseModel):
    id: str
    url: str
    events: list[str]
    status: str
