from app.core.database import get_driver
from app.services.ingestion import get_memory_store
from app.models.schemas import StatsResponse


def get_stats() -> StatsResponse:
    driver = get_driver()

    if driver:
        with driver.session() as session:
            entity_count = session.run(
                "MATCH (e:Entity) RETURN count(e) as c"
            ).single()["c"]
            rel_count = session.run(
                "MATCH ()-[r]->() WHERE type(r) <> 'MENTIONED_IN' RETURN count(r) as c"
            ).single()["c"]
            conflict_count = session.run(
                "MATCH (e:Entity {has_conflict: true}) RETURN count(e) as c"
            ).single()["c"]
            dept_result = session.run(
                """
                MATCH (ep:Episode)
                WHERE ep.department IS NOT NULL AND ep.department <> ''
                RETURN ep.department as dept, count(ep) as c
                """
            )
            dept_breakdown = {r["dept"]: r["c"] for r in dept_result if r["dept"]}

        return StatsResponse(
            entity_count=entity_count,
            relationship_count=rel_count,
            conflict_count=conflict_count,
            department_breakdown=dept_breakdown,
        )
    else:
        store = get_memory_store()
        entities = set()
        conflicts = 0
        dept_breakdown: dict[str, int] = {}

        for rel in store["relationships"]:
            entities.add(rel["subject"])
            entities.add(rel["object"])
            dept = rel.get("metadata", {}).get("department", "")
            if dept:
                dept_breakdown[dept] = dept_breakdown.get(dept, 0) + 1

        for data in store["entities"].values():
            if data.get("has_conflict"):
                conflicts += 1

        return StatsResponse(
            entity_count=len(entities),
            relationship_count=len(store["relationships"]),
            conflict_count=conflicts,
            department_breakdown=dept_breakdown,
        )
