"""Explanation service — explain reasoning paths in plain English."""
from __future__ import annotations
import logging
from app.core.database import get_driver
from app.services.ingestion import get_memory_store
from app.services.reasoning import _extract_search_keywords
from app.models.schemas import ExplainRequest, ExplainResponse

logger = logging.getLogger(__name__)


def explain(request: ExplainRequest, user_id: str) -> ExplainResponse:
    """Explain why the AI reached a conclusion about a question."""
    driver = get_driver()
    question = request.question
    keywords = _extract_search_keywords(question)
    evidence_chain: list[dict] = []
    sources: set[str] = set()

    if driver and keywords:
        with driver.session() as session:
            # Find paths that connect to the query entities
            result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})-[r]->(o)
                WHERE any(kw IN $keywords WHERE toLower(e.name) CONTAINS kw)
                  AND type(r) <> 'MENTIONED_IN'
                RETURN e.name AS subject, type(r) AS relation,
                       coalesce(o.name, o.value) AS object,
                       r.source AS source, r.event_time AS event_time,
                       r.has_conflict AS has_conflict
                ORDER BY r.event_time DESC
                LIMIT 20
                """,
                keywords=keywords, user_id=user_id,
            )
            for record in result:
                evidence_chain.append({
                    "subject": record["subject"],
                    "relation": record["relation"],
                    "object": str(record["object"] or ""),
                    "source": record["source"] or "",
                    "event_time": record["event_time"] or "",
                    "has_conflict": bool(record["has_conflict"]),
                })
                if record["source"]:
                    sources.add(record["source"])
    else:
        # In-memory fallback
        store = get_memory_store(user_id)
        for rel in store["relationships"]:
            subject_l = rel["subject"].lower()
            obj_l = rel["object"].lower()
            if any(kw in subject_l or kw in obj_l for kw in keywords):
                key = f"{rel['subject']}:{rel['relation']}"
                entity_data = store["entities"].get(key, {})
                evidence_chain.append({
                    "subject": rel["subject"],
                    "relation": rel["relation"],
                    "object": rel["object"],
                    "source": rel.get("source", ""),
                    "event_time": rel.get("event_time", ""),
                    "has_conflict": entity_data.get("has_conflict", False),
                })
                if rel.get("source"):
                    sources.add(rel["source"])
                if len(evidence_chain) >= 20:
                    break

    # Generate explanation from evidence
    explanation, confidence = _build_explanation(question, evidence_chain, request.context)

    return ExplainResponse(
        question=question,
        explanation=explanation,
        evidence_chain=evidence_chain,
        confidence=confidence,
        sources=sorted(sources),
    )


def _build_explanation(
    question: str,
    evidence_chain: list[dict],
    context: str | None,
) -> tuple[str, float]:
    """Build a plain-English explanation from the evidence chain."""
    if not evidence_chain:
        return (
            f"No relevant evidence found in the knowledge graph for: '{question}'. "
            f"Try ingesting related data first.",
            0.0,
        )

    parts = [f"Regarding '{question}':"]

    # Group evidence by subject
    by_subject: dict[str, list[dict]] = {}
    for ev in evidence_chain:
        by_subject.setdefault(ev["subject"], []).append(ev)

    conflict_count = 0
    for subject, evidences in by_subject.items():
        subject_parts = [f"\n{subject}:"]
        for ev in evidences:
            line = f"  - {ev['relation']} → {ev['object']}"
            if ev.get("event_time"):
                line += f" (as of {ev['event_time']})"
            if ev.get("source"):
                line += f" [source: {ev['source']}]"
            if ev.get("has_conflict"):
                line += " ⚠ CONFLICT"
                conflict_count += 1
            subject_parts.append(line)
        parts.extend(subject_parts)

    if conflict_count:
        parts.append(
            f"\nNote: {conflict_count} conflicting data point(s) found. "
            f"Results may be unreliable for conflicted attributes."
        )

    if context:
        parts.append(f"\nAdditional context provided: {context}")

    # Confidence: based on evidence quantity and conflict ratio
    base_confidence = min(0.3 + (len(evidence_chain) * 0.05), 0.9)
    if conflict_count:
        base_confidence *= max(0.4, 1.0 - (conflict_count / len(evidence_chain)))

    return "\n".join(parts), round(base_confidence, 2)
