"""Prediction service — infer future state/behavior of entities from temporal graph."""
from __future__ import annotations
import logging
from app.core.database import get_driver
from app.services.ingestion import get_memory_store
from app.models.schemas import PredictRequest, PredictResponse

logger = logging.getLogger(__name__)


def predict(request: PredictRequest, user_id: str) -> PredictResponse:
    """Predict future state of an entity based on its graph context and temporal history."""
    driver = get_driver()
    entity_id = request.entity_id
    predictions: list[dict] = []
    graph_context: list[dict] = []

    if driver:
        with driver.session() as session:
            # Load entity's full subgraph (N-hop neighbors)
            result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})
                WHERE e.name = $entity_id OR toLower(e.name) CONTAINS toLower($entity_id)
                WITH e LIMIT 1
                OPTIONAL MATCH (e)-[r]->(o)
                WHERE type(r) <> 'MENTIONED_IN'
                RETURN e.name AS entity_name, type(r) AS relation,
                       coalesce(o.name, o.value) AS object,
                       r.event_time AS event_time, r.source AS source,
                       r.has_conflict AS has_conflict
                ORDER BY r.event_time ASC
                """,
                entity_id=entity_id, user_id=user_id,
            )

            entity_name = entity_id
            history: list[dict] = []
            for record in result:
                entity_name = record["entity_name"] or entity_id
                if record["relation"]:
                    entry = {
                        "relation": record["relation"],
                        "object": str(record["object"] or ""),
                        "event_time": record["event_time"] or "",
                        "source": record["source"] or "",
                    }
                    history.append(entry)
                    graph_context.append({
                        "subject": entity_name,
                        "relation": record["relation"],
                        "object": str(record["object"] or ""),
                        "event_time": record["event_time"] or "",
                    })

            # Analyze temporal patterns for predictions
            if history:
                predictions = _analyze_patterns(entity_name, history, request.question)

    else:
        # In-memory fallback
        store = get_memory_store(user_id)
        history = []
        entity_name = entity_id
        for rel in store["relationships"]:
            if entity_id.lower() in rel["subject"].lower():
                entity_name = rel["subject"]
                entry = {
                    "relation": rel["relation"],
                    "object": rel["object"],
                    "event_time": rel.get("event_time", ""),
                    "source": rel.get("source", ""),
                }
                history.append(entry)
                graph_context.append({
                    "subject": rel["subject"],
                    "relation": rel["relation"],
                    "object": rel["object"],
                    "event_time": rel.get("event_time", ""),
                })

        if history:
            predictions = _analyze_patterns(entity_name, history, request.question)

    if not predictions:
        predictions.append({
            "prediction": f"Insufficient data to make predictions about {entity_id}.",
            "confidence": 0.0,
            "reasoning_path": "No temporal history available for pattern analysis.",
        })

    return PredictResponse(
        entity_id=entity_id,
        predictions=predictions,
        graph_context=graph_context,
    )


def _analyze_patterns(entity_name: str, history: list[dict], question: str | None) -> list[dict]:
    """Analyze temporal patterns in entity history to generate predictions."""
    predictions = []

    # Group by relation type to find temporal trends
    by_relation: dict[str, list[dict]] = {}
    for entry in history:
        by_relation.setdefault(entry["relation"], []).append(entry)

    for relation, entries in by_relation.items():
        if len(entries) >= 2:
            # Detect value changes over time
            values = [e["object"] for e in entries]
            times = [e["event_time"] for e in entries]
            unique_values = list(dict.fromkeys(values))

            if len(unique_values) > 1:
                latest = entries[-1]
                previous = entries[-2]
                predictions.append({
                    "prediction": (
                        f"{entity_name}'s {relation} has changed from "
                        f"'{previous['object']}' to '{latest['object']}'. "
                        f"Based on {len(entries)} historical changes, this attribute is volatile."
                    ),
                    "confidence": min(0.3 + (len(entries) * 0.1), 0.85),
                    "reasoning_path": (
                        f"Observed {len(entries)} changes: "
                        + " → ".join(f"{v} ({t})" for v, t in zip(values[-3:], times[-3:]))
                    ),
                })
        elif len(entries) == 1:
            entry = entries[0]
            predictions.append({
                "prediction": (
                    f"{entity_name} has {relation} = '{entry['object']}' "
                    f"(single observation from {entry['source']}). "
                    f"Stability cannot be assessed with one data point."
                ),
                "confidence": 0.3,
                "reasoning_path": f"Single observation: {entry['object']} at {entry['event_time']}",
            })

    return predictions
