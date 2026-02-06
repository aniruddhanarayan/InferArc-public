from __future__ import annotations
import re
import uuid
import logging
from datetime import datetime
from app.core.database import get_driver
from app.models.schemas import IngestRequest, IngestResponse

logger = logging.getLogger(__name__)

# Per-user in-memory fallback stores (keyed by user_id)
_memory_stores: dict[str, dict] = {}

# Controlled set of valid Neo4j relationship types
VALID_RELATIONS = {
    "HAS_LEAD_TIME", "HAS_STATUS", "HAS_PRICE", "HAS_DEADLINE",
    "ASSIGNED_TO", "DEPENDS_ON", "APPROVED_BY", "PURCHASED",
    "SUPPLIES", "MENTIONED_IN",
}


def _get_user_store(user_id: str) -> dict:
    """Get or create the in-memory store for a specific user."""
    if user_id not in _memory_stores:
        _memory_stores[user_id] = {"entities": {}, "relationships": [], "episodes": []}
    return _memory_stores[user_id]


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


def _detect_conflicts(triplets: list[dict], user_id: str) -> list[dict]:
    """Check if new triplets contradict existing data for the given user."""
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
                    MATCH (s:Entity {name: $subject, user_id: $user_id})-[r]->(o)
                    WHERE type(r) = $relation
                    RETURN o.name as old_value, o.value as old_val,
                           r.source as old_source, r.event_time as old_time
                    ORDER BY r.event_time DESC
                    """,
                    subject=subject, relation=relation, user_id=user_id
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
                        break
        else:
            store = _get_user_store(user_id)
            key = f"{subject}:{relation}"
            if key in store["entities"]:
                existing = store["entities"][key]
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


def _store_in_neo4j(triplets: list[dict], conflicts: list[dict], user_id: str):
    """Store triplets in Neo4j with conflict flags, scoped to user_id."""
    driver = get_driver()
    if not driver:
        store = _get_user_store(user_id)
        for t in triplets:
            key = f"{t['subject']}:{t['relation']}"
            has_conflict = any(
                c["entity"] == t["subject"] and c["property"] == t["relation"]
                for c in conflicts
            )
            store["entities"][key] = {
                "value": t["object"],
                "source": t["source"],
                "event_time": t["event_time"],
                "has_conflict": has_conflict,
                "metadata": t.get("metadata", {}),
            }
            store["relationships"].append(t)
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
                MERGE (s:Entity {{name: $subject, user_id: $user_id}})
                ON CREATE SET s.entity_id = $sid, s.created_at = $now, s.type = 'Entity'
                MERGE (o:Entity {{name: $object, user_id: $user_id}})
                ON CREATE SET o.entity_id = $oid, o.created_at = $now,
                    o.type = 'Attribute', o.value = $object
                CREATE (s)-[r:{rel_type} {{
                    source: $source,
                    event_time: $event_time,
                    ingestion_time: $ingestion_time,
                    has_conflict: $has_conflict
                }}]->(o)
                WITH s
                MERGE (ep:Episode {{source: $source, user_id: $user_id}})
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
                user_id=user_id,
            )

            if has_conflict:
                session.run(
                    """
                    MATCH (s:Entity {name: $subject, user_id: $user_id})
                    SET s.has_conflict = true
                    """,
                    subject=t["subject"],
                    user_id=user_id,
                )


def ingest(request: IngestRequest, user_id: str) -> IngestResponse:
    """Main ingestion pipeline: extract, detect conflicts, store."""
    triplets = _extract_triplets(request.content, request.source, request.metadata)
    conflicts = _detect_conflicts(triplets, user_id)
    _store_in_neo4j(triplets, conflicts, user_id)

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


def ingest_batch(requests: list[IngestRequest], user_id: str) -> dict:
    """Batched ingestion using UNWIND — ~5 Cypher queries total instead of N per doc."""
    driver = get_driver()
    now = datetime.now().isoformat()

    # Phase 1: Extract all triplets (CPU only, instant)
    all_triplets = []
    for req in requests:
        all_triplets.extend(_extract_triplets(req.content, req.source, req.metadata))

    if not all_triplets:
        return {"documents_processed": len(requests), "total_entities": 0,
                "total_relationships": 0, "total_conflicts": 0, "conflicts": []}

    # Phase 2: Conflict detection
    all_conflicts: list[dict] = []
    if driver:
        check_items = [{"subject": t["subject"], "relation": t["relation"],
                        "new_value": t["object"], "source": t["source"],
                        "event_time": t.get("event_time", "")} for t in all_triplets]
        with driver.session() as session:
            result = session.run(
                """
                UNWIND $items AS item
                MATCH (s:Entity {name: item.subject, user_id: $user_id})-[r]->(o)
                WHERE type(r) = item.relation
                WITH item, o, r ORDER BY r.event_time DESC
                WITH item, collect({val: coalesce(o.name, o.value), src: r.source, t: r.event_time})[0] AS latest
                WHERE latest IS NOT NULL AND toString(latest.val) <> item.new_value
                RETURN item.subject AS entity, item.relation AS property,
                       toString(latest.val) AS old_value, item.new_value AS new_value,
                       latest.src AS old_source, item.source AS new_source,
                       latest.t AS old_time, item.event_time AS new_time
                """,
                items=check_items, user_id=user_id,
            )
            for record in result:
                old_time = record["old_time"] or ""
                new_time = record["new_time"] or ""
                severity = "HIGH" if (old_time == new_time or record["property"] == "HAS_STATUS") else "MEDIUM"
                all_conflicts.append({
                    "entity": record["entity"], "property": record["property"],
                    "old_value": record["old_value"], "new_value": record["new_value"],
                    "old_source": record["old_source"], "new_source": record["new_source"],
                    "old_time": old_time, "new_time": new_time, "severity": severity,
                })
    else:
        store = _get_user_store(user_id)
        for t in all_triplets:
            key = f"{t['subject']}:{t['relation']}"
            if key in store["entities"]:
                existing = store["entities"][key]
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

    # Phase 3: Batch storage
    conflict_set = {(c["entity"], c["property"]) for c in all_conflicts}
    if driver:
        by_type: dict[str, list[dict]] = {}
        for t in all_triplets:
            rel_type = t["relation"] if t["relation"] in VALID_RELATIONS else "RELATION"
            has_conflict = (t["subject"], t["relation"]) in conflict_set
            by_type.setdefault(rel_type, []).append({
                "subject": t["subject"], "object": t["object"],
                "source": t["source"], "event_time": t["event_time"],
                "ingestion_time": t["ingestion_time"], "has_conflict": has_conflict,
                "department": t.get("metadata", {}).get("department", ""),
                "sid": str(uuid.uuid4()), "oid": str(uuid.uuid4()),
            })

        with driver.session() as session:
            for rel_type, items in by_type.items():
                session.run(
                    f"""
                    UNWIND $items AS t
                    MERGE (s:Entity {{name: t.subject, user_id: $user_id}})
                    ON CREATE SET s.entity_id = t.sid, s.created_at = $now, s.type = 'Entity'
                    MERGE (o:Entity {{name: t.object, user_id: $user_id}})
                    ON CREATE SET o.entity_id = t.oid, o.created_at = $now,
                        o.type = 'Attribute', o.value = t.object
                    CREATE (s)-[r:{rel_type} {{
                        source: t.source, event_time: t.event_time,
                        ingestion_time: t.ingestion_time, has_conflict: t.has_conflict
                    }}]->(o)
                    WITH s, t
                    MERGE (ep:Episode {{source: t.source, user_id: $user_id}})
                    ON CREATE SET ep.event_time = t.event_time,
                        ep.ingestion_time = t.ingestion_time,
                        ep.department = t.department
                    MERGE (s)-[:MENTIONED_IN]->(ep)
                    """,
                    items=items, now=now, user_id=user_id,
                )

            conflict_entities = list({c["entity"] for c in all_conflicts})
            if conflict_entities:
                session.run(
                    "UNWIND $names AS name MATCH (s:Entity {name: name, user_id: $user_id}) SET s.has_conflict = true",
                    names=conflict_entities, user_id=user_id,
                )
    else:
        store = _get_user_store(user_id)
        for t in all_triplets:
            key = f"{t['subject']}:{t['relation']}"
            has_conflict = (t["subject"], t["relation"]) in conflict_set
            store["entities"][key] = {
                "value": t["object"], "source": t["source"],
                "event_time": t["event_time"], "has_conflict": has_conflict,
                "metadata": t.get("metadata", {}),
            }
            store["relationships"].append(t)

    return {
        "documents_processed": len(requests),
        "total_entities": len({t["subject"] for t in all_triplets}),
        "total_relationships": len(all_triplets),
        "total_conflicts": len(all_conflicts),
        "conflicts": all_conflicts,
    }


def get_memory_store(user_id: str) -> dict:
    """Expose in-memory store for a specific user."""
    return _get_user_store(user_id)
