"""Graph management service — direct CRUD for entities, relationships, and facts."""
from __future__ import annotations
import uuid
import logging
from datetime import datetime
from app.core.database import get_driver
from app.services.ingestion import get_memory_store, VALID_RELATIONS
from app.models.schemas import EntityCreate, RelationshipCreate, FactCreate, ResolveRequest

logger = logging.getLogger(__name__)


def create_entity(entity: EntityCreate, user_id: str) -> dict:
    """Create or merge an entity node in the user's graph."""
    driver = get_driver()
    entity_id = str(uuid.uuid4())
    now = datetime.now().isoformat()

    if driver:
        with driver.session() as session:
            result = session.run(
                """
                MERGE (e:Entity {name: $name, user_id: $user_id})
                ON CREATE SET e.entity_id = $entity_id, e.created_at = $now,
                    e.type = $type
                SET e += $properties
                RETURN e.entity_id AS entity_id, e.name AS name, e.type AS type
                """,
                name=entity.name, user_id=user_id, entity_id=entity_id,
                now=now, type=entity.type, properties=entity.properties,
            )
            record = result.single()
            if entity.source:
                session.run(
                    """
                    MATCH (e:Entity {name: $name, user_id: $user_id})
                    MERGE (ep:Episode {source: $source, user_id: $user_id})
                    ON CREATE SET ep.event_time = $now, ep.ingestion_time = $now
                    MERGE (e)-[:MENTIONED_IN]->(ep)
                    """,
                    name=entity.name, user_id=user_id, source=entity.source, now=now,
                )
            return {
                "entity_id": record["entity_id"],
                "name": record["name"],
                "type": record["type"],
                "status": "created",
            }
    else:
        store = get_memory_store(user_id)
        key = f"{entity.name}:ENTITY"
        store["entities"][key] = {
            "value": entity.name,
            "source": entity.source or "",
            "event_time": now,
            "has_conflict": False,
            "metadata": entity.properties,
        }
        return {
            "entity_id": entity_id,
            "name": entity.name,
            "type": entity.type,
            "status": "created",
        }


def list_entities(user_id: str, page: int = 1, limit: int = 50) -> dict:
    """List entities for a user with pagination."""
    driver = get_driver()
    skip = (page - 1) * limit

    if driver:
        with driver.session() as session:
            count_result = session.run(
                "MATCH (e:Entity {user_id: $user_id}) RETURN count(e) AS total",
                user_id=user_id,
            ).single()
            total = count_result["total"]

            result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})
                RETURN e.name AS name, e.type AS type, e.entity_id AS entity_id,
                       e.has_conflict AS has_conflict, e.created_at AS created_at
                ORDER BY e.created_at DESC
                SKIP $skip LIMIT $limit
                """,
                user_id=user_id, skip=skip, limit=limit,
            )
            entities = []
            for record in result:
                entities.append({
                    "name": record["name"],
                    "type": record["type"] or "Entity",
                    "entity_id": record["entity_id"] or "",
                    "has_conflict": bool(record["has_conflict"]),
                    "properties": {},
                })
            return {"entities": entities, "total": total}
    else:
        store = get_memory_store(user_id)
        all_entities = set()
        for rel in store["relationships"]:
            all_entities.add(rel["subject"])

        entity_list = []
        for name in sorted(all_entities):
            entity_list.append({
                "name": name,
                "type": "Entity",
                "entity_id": "",
                "has_conflict": False,
                "properties": {},
            })

        total = len(entity_list)
        paginated = entity_list[skip : skip + limit]
        return {"entities": paginated, "total": total}


def get_entity(entity_id: str, user_id: str) -> dict:
    """Get an entity with its relationships."""
    driver = get_driver()

    if driver:
        with driver.session() as session:
            # Get entity
            entity_result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})
                WHERE e.name = $entity_id OR e.entity_id = $entity_id
                RETURN e.name AS name, e.type AS type, e.entity_id AS entity_id,
                       e.has_conflict AS has_conflict, e.created_at AS created_at
                LIMIT 1
                """,
                entity_id=entity_id, user_id=user_id,
            ).single()

            if not entity_result:
                return {"error": "Entity not found"}

            # Get relationships
            rel_result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})-[r]->(o)
                WHERE (e.name = $entity_id OR e.entity_id = $entity_id)
                  AND type(r) <> 'MENTIONED_IN'
                RETURN type(r) AS relation, coalesce(o.name, o.value) AS target,
                       r.source AS source, r.event_time AS event_time
                """,
                entity_id=entity_id, user_id=user_id,
            )
            relationships = [dict(r) for r in rel_result]

            return {
                "name": entity_result["name"],
                "type": entity_result["type"] or "Entity",
                "entity_id": entity_result["entity_id"] or "",
                "has_conflict": bool(entity_result["has_conflict"]),
                "relationships": relationships,
            }
    else:
        store = get_memory_store(user_id)
        relationships = []
        found = False
        for rel in store["relationships"]:
            if entity_id.lower() in rel["subject"].lower():
                found = True
                relationships.append({
                    "relation": rel["relation"],
                    "target": rel["object"],
                    "source": rel.get("source", ""),
                    "event_time": rel.get("event_time", ""),
                })

        if not found:
            return {"error": "Entity not found"}

        return {
            "name": entity_id,
            "type": "Entity",
            "entity_id": "",
            "has_conflict": False,
            "relationships": relationships,
        }


def create_relationship(rel: RelationshipCreate, user_id: str) -> dict:
    """Create a typed edge between two entities."""
    driver = get_driver()
    now = datetime.now().isoformat()

    rel_type = rel.relation if rel.relation in VALID_RELATIONS else "RELATION"

    if driver:
        with driver.session() as session:
            session.run(
                f"""
                MERGE (s:Entity {{name: $subject, user_id: $user_id}})
                ON CREATE SET s.entity_id = $sid, s.created_at = $now, s.type = 'Entity'
                MERGE (o:Entity {{name: $object, user_id: $user_id}})
                ON CREATE SET o.entity_id = $oid, o.created_at = $now, o.type = 'Entity'
                CREATE (s)-[r:{rel_type} {{
                    source: 'api', event_time: $now, ingestion_time: $now,
                    has_conflict: false
                }}]->(o)
                """,
                subject=rel.subject, object=rel.object, user_id=user_id,
                sid=str(uuid.uuid4()), oid=str(uuid.uuid4()), now=now,
            )
        return {
            "subject": rel.subject,
            "relation": rel.relation,
            "object": rel.object,
            "status": "created",
        }
    else:
        store = get_memory_store(user_id)
        store["relationships"].append({
            "subject": rel.subject,
            "relation": rel.relation,
            "object": rel.object,
            "source": "api",
            "event_time": now,
            "ingestion_time": now,
            "metadata": rel.metadata,
        })
        return {
            "subject": rel.subject,
            "relation": rel.relation,
            "object": rel.object,
            "status": "created",
        }


def create_fact(fact: FactCreate, user_id: str) -> dict:
    """Add a temporal fact (triplet with validity window) and run conflict detection."""
    driver = get_driver()
    now = datetime.now().isoformat()
    rel_type = fact.predicate if fact.predicate in VALID_RELATIONS else "RELATION"

    if driver:
        with driver.session() as session:
            # Check for conflicts
            conflict = None
            existing = session.run(
                """
                MATCH (s:Entity {name: $subject, user_id: $user_id})-[r]->(o)
                WHERE type(r) = $relation
                RETURN coalesce(o.name, o.value) AS old_value, r.source AS old_source
                ORDER BY r.event_time DESC LIMIT 1
                """,
                subject=fact.subject, user_id=user_id, relation=fact.predicate,
            ).single()

            has_conflict = False
            if existing and str(existing["old_value"]) != fact.object:
                has_conflict = True
                conflict = {
                    "entity": fact.subject,
                    "property": fact.predicate,
                    "old_value": str(existing["old_value"]),
                    "new_value": fact.object,
                    "old_source": existing["old_source"],
                    "new_source": fact.source,
                }

            session.run(
                f"""
                MERGE (s:Entity {{name: $subject, user_id: $user_id}})
                ON CREATE SET s.entity_id = $sid, s.created_at = $now, s.type = 'Entity'
                MERGE (o:Entity {{name: $object, user_id: $user_id}})
                ON CREATE SET o.entity_id = $oid, o.created_at = $now,
                    o.type = 'Attribute', o.value = $object
                CREATE (s)-[r:{rel_type} {{
                    source: $source, event_time: $now, ingestion_time: $now,
                    has_conflict: $has_conflict,
                    valid_from: $valid_from, valid_to: $valid_to
                }}]->(o)
                """,
                subject=fact.subject, object=fact.object, user_id=user_id,
                source=fact.source, has_conflict=has_conflict,
                valid_from=fact.valid_from or "", valid_to=fact.valid_to or "",
                sid=str(uuid.uuid4()), oid=str(uuid.uuid4()), now=now,
            )

            if has_conflict:
                session.run(
                    "MATCH (s:Entity {name: $subject, user_id: $user_id}) SET s.has_conflict = true",
                    subject=fact.subject, user_id=user_id,
                )

            result = {
                "subject": fact.subject,
                "predicate": fact.predicate,
                "object": fact.object,
                "source": fact.source,
                "status": "created",
                "has_conflict": has_conflict,
            }
            if conflict:
                result["conflict"] = conflict
            return result

    else:
        store = get_memory_store(user_id)
        key = f"{fact.subject}:{fact.predicate}"
        has_conflict = False
        conflict = None

        if key in store["entities"]:
            existing = store["entities"][key]
            if existing["value"] != fact.object:
                has_conflict = True
                conflict = {
                    "entity": fact.subject,
                    "property": fact.predicate,
                    "old_value": existing["value"],
                    "new_value": fact.object,
                }

        store["entities"][key] = {
            "value": fact.object,
            "source": fact.source,
            "event_time": now,
            "has_conflict": has_conflict,
            "metadata": {"valid_from": fact.valid_from, "valid_to": fact.valid_to},
        }
        store["relationships"].append({
            "subject": fact.subject,
            "relation": fact.predicate,
            "object": fact.object,
            "source": fact.source,
            "event_time": now,
            "ingestion_time": now,
            "metadata": {},
        })

        result = {
            "subject": fact.subject,
            "predicate": fact.predicate,
            "object": fact.object,
            "source": fact.source,
            "status": "created",
            "has_conflict": has_conflict,
        }
        if conflict:
            result["conflict"] = conflict
        return result


def resolve_conflict(req: ResolveRequest, user_id: str) -> dict:
    """Mark one side of a conflict as authoritative and clear the conflict flag."""
    driver = get_driver()
    now = datetime.now().isoformat()

    if driver:
        with driver.session() as session:
            # Mark losing relationships as superseded, winning one as authoritative
            session.run(
                """
                MATCH (s:Entity {name: $entity, user_id: $user_id})-[r]->(o)
                WHERE type(r) = $relation
                SET r.has_conflict = false,
                    r.superseded = CASE WHEN coalesce(o.name, o.value) <> $winning_value THEN true ELSE false END,
                    r.resolved_at = CASE WHEN coalesce(o.name, o.value) = $winning_value THEN $now ELSE r.resolved_at END,
                    r.resolution_reason = CASE WHEN coalesce(o.name, o.value) = $winning_value THEN $reason ELSE r.resolution_reason END
                """,
                entity=req.entity, user_id=user_id, relation=req.property,
                winning_value=req.winning_value, now=now,
                reason=req.reason or "Manual resolution",
            )

            # Check if entity still has any remaining conflicts
            remaining = session.run(
                """
                MATCH (s:Entity {name: $entity, user_id: $user_id})-[r]->(o)
                WHERE r.has_conflict = true
                RETURN count(r) AS cnt
                """,
                entity=req.entity, user_id=user_id,
            ).single()
            conflicts_remaining = remaining["cnt"] if remaining else 0

            # Clear entity-level conflict flag if no conflicts remain
            if conflicts_remaining == 0:
                session.run(
                    "MATCH (s:Entity {name: $entity, user_id: $user_id}) SET s.has_conflict = false",
                    entity=req.entity, user_id=user_id,
                )

            return {
                "entity": req.entity,
                "property": req.property,
                "resolved_value": req.winning_value,
                "resolved_source": req.winning_source,
                "status": "resolved",
                "conflicts_remaining": conflicts_remaining,
            }
    else:
        store = get_memory_store(user_id)
        key = f"{req.entity}:{req.property}"

        # Update the entity store with the winning value
        if key in store["entities"]:
            store["entities"][key]["value"] = req.winning_value
            store["entities"][key]["source"] = req.winning_source
            store["entities"][key]["has_conflict"] = False
            store["entities"][key]["resolved_at"] = now
            store["entities"][key]["resolution_reason"] = req.reason or "Manual resolution"

        # Count remaining conflicts for this entity
        conflicts_remaining = sum(
            1 for k, v in store["entities"].items()
            if k.startswith(f"{req.entity}:") and v.get("has_conflict", False)
        )

        return {
            "entity": req.entity,
            "property": req.property,
            "resolved_value": req.winning_value,
            "resolved_source": req.winning_source,
            "status": "resolved",
            "conflicts_remaining": conflicts_remaining,
        }
