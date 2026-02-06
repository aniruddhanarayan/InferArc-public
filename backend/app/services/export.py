from __future__ import annotations
import csv
import io
from app.core.database import get_driver
from app.services.ingestion import get_memory_store


def export_graph_json(user_id: str) -> dict:
    """Export entire graph as JSON (nodes + edges) for a specific user."""
    driver = get_driver()
    if driver:
        with driver.session() as session:
            nodes_result = session.run(
                "MATCH (e:Entity {user_id: $user_id}) RETURN e.name as name, e.type as type, "
                "e.has_conflict as has_conflict, e.created_at as created_at, "
                "e.value as value, e.entity_id as entity_id",
                user_id=user_id,
            )
            nodes = [dict(r) for r in nodes_result]

            edges_result = session.run(
                "MATCH (s:Entity {user_id: $user_id})-[r]->(o:Entity) "
                "WHERE type(r) <> 'MENTIONED_IN' "
                "RETURN s.name as source, type(r) as relation, o.name as target, "
                "r.event_time as event_time, r.source as doc_source, "
                "r.has_conflict as has_conflict",
                user_id=user_id,
            )
            edges = [dict(r) for r in edges_result]
        return {"nodes": nodes, "edges": edges}
    else:
        store = get_memory_store(user_id)
        entities: dict[str, dict] = {}
        for rel in store["relationships"]:
            if rel["subject"] not in entities:
                entities[rel["subject"]] = {"name": rel["subject"], "type": "Entity"}
            if rel["object"] not in entities:
                entities[rel["object"]] = {"name": rel["object"], "type": "Attribute"}

        # Mark conflicts
        for key, data in store["entities"].items():
            entity_name = key.split(":")[0]
            if entity_name in entities and data.get("has_conflict"):
                entities[entity_name]["has_conflict"] = True

        nodes = list(entities.values())
        edges = [
            {
                "source": r["subject"],
                "relation": r["relation"],
                "target": r["object"],
                "event_time": r.get("event_time", ""),
                "doc_source": r.get("source", ""),
            }
            for r in store["relationships"]
        ]
        return {"nodes": nodes, "edges": edges}


def export_timeline_csv(entity_id: str, start_date: str, end_date: str, user_id: str) -> str:
    """Export entity timeline as CSV string."""
    from app.services.temporal import diff
    from app.models.schemas import DiffRequest

    result = diff(DiffRequest(entity_id=entity_id, start_date=start_date, end_date=end_date), user_id)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["timestamp", "property", "old_value", "new_value", "source", "has_conflict"])
    for change in result.timeline:
        writer.writerow([
            change.timestamp, change.property, change.old_value or "",
            change.new_value, change.source, change.has_conflict
        ])
    return output.getvalue()
