from __future__ import annotations
import logging
from app.core.database import get_driver
from app.models.schemas import DiffRequest, DiffResponse, StateChange

logger = logging.getLogger(__name__)


def _diff_neo4j(request: DiffRequest, user_id: str) -> DiffResponse:
    """Query Neo4j for temporal state changes of an entity."""
    driver = get_driver()
    changes = []
    conflicts_count = 0

    if not driver:
        return _diff_memory(request, user_id)

    with driver.session() as session:
        result = session.run(
            """
            MATCH (e:Entity {user_id: $user_id})-[r]->(v)
            WHERE (e.name = $entity_id OR e.entity_id = $entity_id
                   OR toLower(e.name) CONTAINS toLower($entity_id))
            AND r.event_time >= $start AND r.event_time <= $end
            RETURN e.name as entity_name, type(r) as property,
                   v.name as value, v.value as val,
                   r.event_time as timestamp, r.source as source,
                   r.has_conflict as has_conflict
            ORDER BY r.event_time ASC
            """,
            entity_id=request.entity_id,
            start=request.start_date,
            end=request.end_date,
            user_id=user_id,
        )

        entity_name = request.entity_id
        prev_values: dict[str, str] = {}

        for record in result:
            entity_name = record["entity_name"] or request.entity_id
            prop = record["property"]
            value = record["value"] or record["val"] or ""
            has_conflict = bool(record["has_conflict"])

            if has_conflict:
                conflicts_count += 1

            changes.append(StateChange(
                timestamp=record["timestamp"] or "",
                property=prop,
                old_value=prev_values.get(prop),
                new_value=str(value),
                source=record["source"] or "",
                has_conflict=has_conflict,
            ))
            prev_values[prop] = str(value)

    return DiffResponse(
        entity_id=request.entity_id,
        entity_name=entity_name,
        timeline=changes,
        total_changes=len(changes),
        conflicts_found=conflicts_count,
    )


def _diff_memory(request: DiffRequest, user_id: str) -> DiffResponse:
    """Fallback: query in-memory store for entity timeline."""
    from app.services.ingestion import get_memory_store
    store = get_memory_store(user_id)
    changes = []
    conflicts_count = 0
    entity_name = request.entity_id
    prev_values: dict[str, str] = {}

    for rel in store["relationships"]:
        subject = rel["subject"]
        if (request.entity_id.lower() in subject.lower() or
            subject.lower() in request.entity_id.lower()):
            entity_name = subject
            event_time = rel.get("event_time", "")
            if event_time and request.start_date <= event_time <= request.end_date:
                prop = rel["relation"]
                value = rel["object"]
                key = f"{subject}:{prop}"
                entity_data = store["entities"].get(key, {})
                has_conflict = entity_data.get("has_conflict", False)

                if has_conflict:
                    conflicts_count += 1

                changes.append(StateChange(
                    timestamp=event_time,
                    property=prop,
                    old_value=prev_values.get(prop),
                    new_value=value,
                    source=rel.get("source", ""),
                    has_conflict=has_conflict,
                ))
                prev_values[prop] = value

    return DiffResponse(
        entity_id=request.entity_id,
        entity_name=entity_name,
        timeline=changes,
        total_changes=len(changes),
        conflicts_found=conflicts_count,
    )


def diff(request: DiffRequest, user_id: str) -> DiffResponse:
    return _diff_neo4j(request, user_id)
