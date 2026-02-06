"""
LangGraph-based reasoning pipeline for multi-hop inference.
Provides structured reasoning over the temporal knowledge graph.
"""
from typing import TypedDict
import logging

logger = logging.getLogger(__name__)


class ReasoningState(TypedDict):
    query: str
    user_id: str
    entities_found: list[str]
    paths_explored: list[str]
    conflicts: list[dict]
    answer: str
    confidence: float
    depth: int
    current_depth: int


def extract_entities(state: ReasoningState) -> ReasoningState:
    """Step 1: Extract key entities from the query."""
    query = state["query"]
    words = query.split()
    entities = [w for w in words if len(w) > 0 and w[0].isupper()] if words else []
    if not entities:
        entities = [query]
    state["entities_found"] = entities
    state["current_depth"] = 0
    return state


def traverse_graph(state: ReasoningState) -> ReasoningState:
    """Step 2: Traverse the graph to find related nodes using Neo4j or in-memory."""
    from app.core.database import get_driver
    from app.services.ingestion import get_memory_store

    driver = get_driver()
    user_id = state["user_id"]
    paths = []

    if driver:
        with driver.session() as session:
            for entity in state["entities_found"]:
                result = session.run(
                    """
                    MATCH (e:Entity {user_id: $user_id})-[r]->(o)
                    WHERE toLower(e.name) CONTAINS toLower($entity)
                    RETURN e.name as subject, type(r) as relation,
                           o.name as object, o.value as val,
                           r.source as source, r.event_time as event_time
                    LIMIT 20
                    """,
                    entity=entity, user_id=user_id,
                )
                for record in result:
                    obj = record["object"] or record["val"] or "?"
                    path = f"{record['subject']} --[{record['relation']}]--> {obj}"
                    if path not in paths:
                        paths.append(path)
    else:
        store = get_memory_store(user_id)
        for entity in state["entities_found"]:
            for rel in store["relationships"]:
                if (entity.lower() in rel["subject"].lower() or
                        entity.lower() in rel["object"].lower()):
                    path = f"{rel['subject']} --[{rel['relation']}]--> {rel['object']}"
                    if path not in paths:
                        paths.append(path)

    state["paths_explored"] = paths
    state["current_depth"] = state["depth"]
    return state


def check_conflicts(state: ReasoningState) -> ReasoningState:
    """Step 3: Detect semantic conflicts in traversed paths."""
    from app.services.ingestion import get_memory_store
    store = get_memory_store(state["user_id"])

    conflicts = []
    for key, data in store["entities"].items():
        if data.get("has_conflict"):
            entity_name = key.split(":")[0]
            if any(entity_name.lower() in e.lower() for e in state["entities_found"]):
                conflicts.append({
                    "entity": entity_name,
                    "property": key.split(":")[1] if ":" in key else "unknown",
                    "message": f"Conflicting data for {entity_name}",
                })

    state["conflicts"] = conflicts
    return state


def synthesize_answer(state: ReasoningState) -> ReasoningState:
    """Step 4: Generate final answer from traversal results."""
    paths = state["paths_explored"]
    conflicts = state["conflicts"]

    if not paths:
        state["answer"] = "No graph paths found for the given query."
        state["confidence"] = 0.0
        return state

    answer_parts = [f"Analyzed {len(paths)} relationship paths."]
    if conflicts:
        answer_parts.append(
            f"ALERT: {len(conflicts)} semantic conflict(s) detected."
        )
        for c in conflicts:
            answer_parts.append(f"  - {c['message']}")
        state["confidence"] = 0.4
    else:
        answer_parts.append("No conflicts detected across the reasoning chain.")
        state["confidence"] = 0.85

    state["answer"] = " ".join(answer_parts)
    return state


def build_reasoning_graph():
    """Build the LangGraph reasoning pipeline."""
    try:
        from langgraph.graph import StateGraph, END

        workflow = StateGraph(ReasoningState)
        workflow.add_node("extract", extract_entities)
        workflow.add_node("traverse", traverse_graph)
        workflow.add_node("detect_conflicts", check_conflicts)
        workflow.add_node("synthesize", synthesize_answer)

        workflow.set_entry_point("extract")
        workflow.add_edge("extract", "traverse")
        workflow.add_edge("traverse", "detect_conflicts")
        workflow.add_edge("detect_conflicts", "synthesize")
        workflow.add_edge("synthesize", END)

        return workflow.compile()
    except Exception as e:
        logger.warning("LangGraph pipeline build failed (%s), using sequential fallback", e)
        return None


def run_reasoning_pipeline(query: str, depth: int = 2, user_id: str = "") -> dict:
    """Execute the reasoning pipeline."""
    graph = build_reasoning_graph()

    initial_state: ReasoningState = {
        "query": query,
        "user_id": user_id,
        "entities_found": [],
        "paths_explored": [],
        "conflicts": [],
        "answer": "",
        "confidence": 0.0,
        "depth": depth,
        "current_depth": 0,
    }

    if graph:
        result = graph.invoke(initial_state)
    else:
        result = extract_entities(initial_state)
        result = traverse_graph(result)
        result = check_conflicts(result)
        result = synthesize_answer(result)

    return result
