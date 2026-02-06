import re
import uuid
import logging
from datetime import datetime
from app.core.database import get_driver
from app.models.schemas import IngestRequest, IngestResponse

logger = logging.getLogger(__name__)

# In-memory fallback store when Neo4j is not available
_memory_store: dict = {"entities": {}, "relationships": [], "episodes": []}

# Controlled set of valid Neo4j relationship types
VALID_RELATIONS = {
    "HAS_LEAD_TIME", "HAS_STATUS", "HAS_PRICE", "HAS_DEADLINE",
    "ASSIGNED_TO", "DEPENDS_ON", "APPROVED_BY", "PURCHASED",
    "SUPPLIES", "MENTIONED_IN",
}


def _extract_triplets(content: str, source: str, metadata: dict) -> list[dict]:
    """Extract entity-relationship-entity triplets from content using heuristics."""
    triplets = []
    content_lower = content.lower()

    patterns = [
        {"keywords": ["lead time", "delivery"], "relation": "HAS_LEAD_TIME"},
        {"keywords": ["status", "is now", "changed to"], "relation": "HAS_STATUS"},
        {"keywords": ["price", "cost", "pricing"], "relation": "HAS_PRICE"},
        {"keywords": ["deadline", "due date", "due by"], "relation": "HAS_DEADLINE"},
        {"keywords": ["assigned to", "owned by", "responsible"], "relation": "ASSIGNED_TO"},
        {"keywords": ["depends on", "requires", "blocked by"], "relation": "DEPENDS_ON"},
        {"keywords": ["approved", "signed off", "confirmed"], "relation": "APPROVED_BY"},
        {"keywords": ["deprecated", "removed", "discontinued"], "relation": "HAS_STATUS"},
        {"keywords": ["available", "active", "enabled"], "relation": "HAS_STATUS"},
        {"keywords": ["bought", "purchased", "ordered"], "relation": "PURCHASED"},
        {"keywords": ["supplies", "provides", "delivers"], "relation": "SUPPLIES"},
    ]

    # Extract entities (capitalized words/phrases)
    entities = re.findall(r'[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*', content)
    # Also extract quoted strings and numbers with units
    values = re.findall(r'(\d+\s*(?:days?|weeks?|months?|hours?|%|\$|USD|EUR))', content)
    values += re.findall(r'"([^"]+)"', content)

    event_time = metadata.get("event_date", datetime.now().isoformat()[:10])
    ingestion_time = datetime.now().isoformat()
    seen_relations = set()

    for pattern in patterns:
        if any(kw in content_lower for kw in pattern["keywords"]):
            relation = pattern["relation"]

            # Deduplicate: skip if we already extracted this exact relation type
            if relation in seen_relations:
                continue
            seen_relations.add(relation)

            subject = entities[0] if entities else source.split(".")[0]

            # Context-aware object assignment per relation type
            if relation in ("ASSIGNED_TO", "DEPENDS_ON", "SUPPLIES") and len(entities) >= 2:
                obj = entities[1]
            elif values:
                obj = values[0]
            elif len(entities) > 1:
                obj = entities[1]
            else:
                obj = content.split()[-1].rstrip(".")

            triplets.append({
                "subject": subject,
                "relation": relation,
                "object": str(obj),
                "source": source,
                "event_time": event_time,
                "ingestion_time": ingestion_time,
                "metadata": metadata,
            })

    if not triplets and entities:
        triplets.append({
            "subject": entities[0],
            "relation": "MENTIONED_IN",
            "object": source,
            "source": source,
            "event_time": event_time,
            "ingestion_time": ingestion_time,
            "metadata": metadata,
        })

    return triplets


def _detect_conflicts(triplets: list[dict]) -> list[dict]:
    """Check if new triplets contradict existing data."""
    conflicts = []
    driver = get_driver()

    for triplet in triplets:
        subject = triplet["subject"]
        relation = triplet["relation"]
        new_value = triplet["object"]
        new_time = triplet.get("event_time", "")

        if driver:
            with driver.session() as session:
                result = session.run(
                    """
                    MATCH (s:Entity {name: $subject})-[r]->(o)
                    WHERE type(r) = $relation
                    RETURN o.name as old_value, o.value as old_val,
                           r.source as old_source, r.event_time as old_time
                    ORDER BY r.event_time DESC
                    """,
                    subject=subject, relation=relation
                )
                for record in result:
                    old_value = record["old_value"] or record["old_val"]
                    if old_value and str(old_value) != str(new_value):
                        old_time = record["old_time"] or ""
                        if old_time == new_time:
                            severity = "HIGH"
                        elif relation == "HAS_STATUS":
                            severity = "HIGH"
                        else:
                            severity = "MEDIUM"
                        conflicts.append({
                            "entity": subject,
                            "property": relation,
                            "old_value": str(old_value),
                            "new_value": str(new_value),
                            "old_source": record["old_source"],
                            "new_source": triplet["source"],
                            "old_time": old_time,
                            "new_time": new_time,
                            "severity": severity,
                        })
                        break  # one conflict per record chain is sufficient
        else:
            key = f"{subject}:{relation}"
            if key in _memory_store["entities"]:
                existing = _memory_store["entities"][key]
                if existing["value"] != new_value:
                    old_time = existing.get("event_time", "")
                    if old_time == new_time:
                        severity = "HIGH"
                    elif relation == "HAS_STATUS":
                        severity = "HIGH"
                    else:
                        severity = "MEDIUM"
                    conflicts.append({
                        "entity": subject,
                        "property": relation,
                        "old_value": existing["value"],
                        "new_value": new_value,
                        "old_source": existing["source"],
                        "new_source": triplet["source"],
                        "old_time": old_time,
                        "new_time": new_time,
                        "severity": severity,
                    })

    return conflicts


def _store_in_neo4j(triplets: list[dict], conflicts: list[dict]):
    """Store triplets in Neo4j with conflict flags."""
    driver = get_driver()
    if not driver:
        for t in triplets:
            key = f"{t['subject']}:{t['relation']}"
            has_conflict = any(
                c["entity"] == t["subject"] and c["property"] == t["relation"]
                for c in conflicts
            )
            _memory_store["entities"][key] = {
                "value": t["object"],
                "source": t["source"],
                "event_time": t["event_time"],
                "has_conflict": has_conflict,
                "metadata": t.get("metadata", {}),
            }
            _memory_store["relationships"].append(t)
        return

    with driver.session() as session:
        for t in triplets:
            has_conflict = any(
                c["entity"] == t["subject"] and c["property"] == t["relation"]
                for c in conflicts
            )
            rel_type = t["relation"] if t["relation"] in VALID_RELATIONS else "RELATION"
            session.run(
                f"""
                MERGE (s:Entity {{name: $subject}})
                ON CREATE SET s.entity_id = $sid, s.created_at = $now, s.type = 'Entity'
                MERGE (o:Entity {{name: $object}})
                ON CREATE SET o.entity_id = $oid, o.created_at = $now,
                    o.type = 'Attribute', o.value = $object
                CREATE (s)-[r:{rel_type} {{
                    source: $source,
                    event_time: $event_time,
                    ingestion_time: $ingestion_time,
                    has_conflict: $has_conflict
                }}]->(o)
                WITH s
                MERGE (ep:Episode {{source: $source}})
                ON CREATE SET ep.event_time = $event_time,
                    ep.ingestion_time = $ingestion_time,
                    ep.department = $department
                MERGE (s)-[:MENTIONED_IN]->(ep)
                """,
                subject=t["subject"],
                object=t["object"],
                source=t["source"],
                event_time=t["event_time"],
                ingestion_time=t["ingestion_time"],
                has_conflict=has_conflict,
                department=t.get("metadata", {}).get("department", ""),
                sid=str(uuid.uuid4()),
                oid=str(uuid.uuid4()),
                now=datetime.now().isoformat(),
            )

            if has_conflict:
                session.run(
                    """
                    MATCH (s:Entity {name: $subject})
                    SET s.has_conflict = true
                    """,
                    subject=t["subject"],
                )


def ingest(request: IngestRequest) -> IngestResponse:
    """Main ingestion pipeline: extract, detect conflicts, store."""
    triplets = _extract_triplets(request.content, request.source, request.metadata)
    conflicts = _detect_conflicts(triplets)
    _store_in_neo4j(triplets, conflicts)

    return IngestResponse(
        status="ingested",
        entities_extracted=len(set(t["subject"] for t in triplets)),
        relationships_created=len(triplets),
        conflicts_detected=conflicts,
        triplets=[{
            "subject": t["subject"],
            "relation": t["relation"],
            "object": t["object"],
        } for t in triplets],
    )


def ingest_batch(requests: list[IngestRequest]) -> dict:
    """Batched ingestion: extract all triplets, detect conflicts, store — using shared sessions."""
    driver = get_driver()
    now = datetime.now().isoformat()

    # Phase 1: Extract all triplets (CPU only, fast)
    all_triplets = []
    doc_boundaries: list[tuple[int, int]] = []  # (start_idx, count) per doc
    for req in requests:
        start = len(all_triplets)
        triplets = _extract_triplets(req.content, req.source, req.metadata)
        all_triplets.extend(triplets)
        doc_boundaries.append((start, len(triplets)))

    # Phase 2: Batch conflict detection (one session)
    all_conflicts: list[dict] = []
    if driver:
        with driver.session() as session:
            for t in all_triplets:
                result = session.run(
                    """
                    MATCH (s:Entity {name: $subject})-[r]->(o)
                    WHERE type(r) = $relation
                    RETURN o.name as old_value, o.value as old_val,
                           r.source as old_source, r.event_time as old_time
                    ORDER BY r.event_time DESC LIMIT 1
                    """,
                    subject=t["subject"], relation=t["relation"],
                )
                for record in result:
                    old_value = record["old_value"] or record["old_val"]
                    if old_value and str(old_value) != str(t["object"]):
                        old_time = record["old_time"] or ""
                        new_time = t.get("event_time", "")
                        severity = "HIGH" if (old_time == new_time or t["relation"] == "HAS_STATUS") else "MEDIUM"
                        all_conflicts.append({
                            "entity": t["subject"], "property": t["relation"],
                            "old_value": str(old_value), "new_value": t["object"],
                            "old_source": record["old_source"], "new_source": t["source"],
                            "old_time": old_time, "new_time": new_time, "severity": severity,
                        })
                        break
    else:
        for t in all_triplets:
            key = f"{t['subject']}:{t['relation']}"
            if key in _memory_store["entities"]:
                existing = _memory_store["entities"][key]
                if existing["value"] != t["object"]:
                    old_time = existing.get("event_time", "")
                    new_time = t.get("event_time", "")
                    severity = "HIGH" if (old_time == new_time or t["relation"] == "HAS_STATUS") else "MEDIUM"
                    all_conflicts.append({
                        "entity": t["subject"], "property": t["relation"],
                        "old_value": existing["value"], "new_value": t["object"],
                        "old_source": existing["source"], "new_source": t["source"],
                        "old_time": old_time, "new_time": new_time, "severity": severity,
                    })

    # Phase 3: Batch storage (one session)
    conflict_set = {(c["entity"], c["property"]) for c in all_conflicts}
    if driver:
        with driver.session() as session:
            for t in all_triplets:
                has_conflict = (t["subject"], t["relation"]) in conflict_set
                rel_type = t["relation"] if t["relation"] in VALID_RELATIONS else "RELATION"
                session.run(
                    f"""
                    MERGE (s:Entity {{name: $subject}})
                    ON CREATE SET s.entity_id = $sid, s.created_at = $now, s.type = 'Entity'
                    MERGE (o:Entity {{name: $object}})
                    ON CREATE SET o.entity_id = $oid, o.created_at = $now,
                        o.type = 'Attribute', o.value = $object
                    CREATE (s)-[r:{rel_type} {{
                        source: $source, event_time: $event_time,
                        ingestion_time: $ingestion_time, has_conflict: $has_conflict
                    }}]->(o)
                    WITH s
                    MERGE (ep:Episode {{source: $source}})
                    ON CREATE SET ep.event_time = $event_time,
                        ep.ingestion_time = $ingestion_time,
                        ep.department = $department
                    MERGE (s)-[:MENTIONED_IN]->(ep)
                    """,
                    subject=t["subject"], object=t["object"], source=t["source"],
                    event_time=t["event_time"], ingestion_time=t["ingestion_time"],
                    has_conflict=has_conflict,
                    department=t.get("metadata", {}).get("department", ""),
                    sid=str(uuid.uuid4()), oid=str(uuid.uuid4()), now=now,
                )
            # Batch-set conflict flags
            conflict_entities = list({c["entity"] for c in all_conflicts})
            if conflict_entities:
                session.run(
                    """
                    UNWIND $names AS name
                    MATCH (s:Entity {name: name})
                    SET s.has_conflict = true
                    """,
                    names=conflict_entities,
                )
    else:
        for t in all_triplets:
            key = f"{t['subject']}:{t['relation']}"
            has_conflict = (t["subject"], t["relation"]) in conflict_set
            _memory_store["entities"][key] = {
                "value": t["object"], "source": t["source"],
                "event_time": t["event_time"], "has_conflict": has_conflict,
                "metadata": t.get("metadata", {}),
            }
            _memory_store["relationships"].append(t)

    # Build per-doc results
    total_entities = len({t["subject"] for t in all_triplets})
    total_relationships = len(all_triplets)

    return {
        "documents_processed": len(requests),
        "total_entities": total_entities,
        "total_relationships": total_relationships,
        "total_conflicts": len(all_conflicts),
        "conflicts": all_conflicts,
    }


def get_memory_store():
    """Expose in-memory store for the reasoning service."""
    return _memory_store
