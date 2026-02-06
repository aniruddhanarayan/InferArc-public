"""Memory recall service — hybrid retrieval from user's temporal knowledge graph."""
from __future__ import annotations
import re
import logging
from datetime import datetime
from app.core.database import get_driver
from app.services.ingestion import get_memory_store
from app.models.schemas import RecallRequest, RecallResponse

logger = logging.getLogger(__name__)

DECAY_HALF_LIFE_DAYS = 180  # Facts lose half their confidence weight every 180 days


def _confidence_decay(event_time: str) -> float:
    """Compute a time-based decay factor between 0.1 and 1.0.

    Uses exponential decay: factor = 2^(-days_since / half_life).
    Newer facts score ~1.0, facts older than a year score ~0.25.
    """
    if not event_time:
        return 0.5  # Unknown age gets neutral weight
    try:
        if "T" in event_time:
            event_dt = datetime.fromisoformat(event_time)
        else:
            event_dt = datetime.strptime(event_time, "%Y-%m-%d")
        days_since = (datetime.now() - event_dt).days
        factor = 2.0 ** (-days_since / DECAY_HALF_LIFE_DAYS)
        return max(0.1, min(1.0, factor))
    except (ValueError, TypeError):
        return 0.5


def _extract_keywords(query: str) -> list[str]:
    """Extract keywords for graph matching."""
    keywords = re.findall(r'[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*', query)
    keywords += [w.rstrip("?.,!") for w in query.split() if len(w) > 3 and w[0].isupper()]
    if not keywords:
        keywords = [w for w in query.lower().split() if len(w) > 3]
    return list(set(k.lower() for k in keywords))


def recall(request: RecallRequest, user_id: str) -> RecallResponse:
    """Retrieve relevant context from the user's knowledge graph."""
    driver = get_driver()
    keywords = _extract_keywords(request.query)
    memories: list[dict] = []
    conflicts: list[dict] = []
    sources: set[str] = set()

    if driver and keywords:
        with driver.session() as session:
            # Fuzzy match entities and get connected subgraph
            result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})-[r]->(o)
                WHERE any(kw IN $keywords WHERE toLower(e.name) CONTAINS kw)
                  AND type(r) <> 'MENTIONED_IN'
                RETURN e.name AS subject, type(r) AS relation,
                       coalesce(o.name, o.value) AS object,
                       r.source AS source, r.event_time AS event_time,
                       r.has_conflict AS has_conflict,
                       e.has_conflict AS entity_conflict
                ORDER BY r.event_time DESC
                LIMIT $limit
                """,
                keywords=keywords, user_id=user_id, limit=request.limit,
            )
            for record in result:
                event_time = record["event_time"] or ""
                decay = _confidence_decay(event_time)
                memory = {
                    "subject": record["subject"],
                    "relation": record["relation"],
                    "object": str(record["object"] or ""),
                    "source": record["source"] or "",
                    "event_time": event_time,
                    "has_conflict": bool(record["has_conflict"]),
                    "confidence": round(decay, 3),
                }
                memories.append(memory)
                if record["source"]:
                    sources.add(record["source"])

                if record["has_conflict"] or record["entity_conflict"]:
                    conflicts.append({
                        "entity": record["subject"],
                        "relation": record["relation"],
                        "message": f"Conflicting data for {record['subject']} on {record['relation']}",
                    })

            # Sort by confidence (newer = higher) so most relevant memories come first
            memories.sort(key=lambda m: m["confidence"], reverse=True)
    else:
        # In-memory fallback
        store = get_memory_store(user_id)
        for rel in store["relationships"]:
            subject_l = rel["subject"].lower()
            obj_l = rel["object"].lower()
            if any(kw in subject_l or kw in obj_l for kw in keywords):
                key = f"{rel['subject']}:{rel['relation']}"
                entity_data = store["entities"].get(key, {})
                event_time = rel.get("event_time", "")
                decay = _confidence_decay(event_time)
                memory = {
                    "subject": rel["subject"],
                    "relation": rel["relation"],
                    "object": rel["object"],
                    "source": rel.get("source", ""),
                    "event_time": event_time,
                    "has_conflict": entity_data.get("has_conflict", False),
                    "confidence": round(decay, 3),
                }
                memories.append(memory)
                if rel.get("source"):
                    sources.add(rel["source"])

                if entity_data.get("has_conflict") and request.include_conflicts:
                    conflicts.append({
                        "entity": rel["subject"],
                        "relation": rel["relation"],
                        "message": f"Conflicting data for {rel['subject']}",
                    })

                if len(memories) >= request.limit:
                    break

        # Sort by confidence (newer = higher)
        memories.sort(key=lambda m: m["confidence"], reverse=True)

    # Build context summary from memories
    if memories:
        summary_parts = [f"Found {len(memories)} relevant memories for '{request.query}'."]
        seen_subjects = set()
        for m in memories[:5]:
            subj = m["subject"]
            if subj not in seen_subjects:
                seen_subjects.add(subj)
                summary_parts.append(f"{subj}: {m['relation']} → {m['object']}")
        if conflicts:
            summary_parts.append(f"Warning: {len(conflicts)} conflict(s) detected in related data.")
        context_summary = " ".join(summary_parts)
    else:
        context_summary = f"No relevant memories found for '{request.query}'."

    return RecallResponse(
        query=request.query,
        memories=memories,
        context_summary=context_summary,
        conflicts=conflicts if request.include_conflicts else [],
        sources=sorted(sources),
    )
