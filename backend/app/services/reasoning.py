from __future__ import annotations
import re
import uuid
import logging
from app.core.database import get_driver
from app.models.schemas import ReasonRequest, ReasonResponse, GraphNode, GraphEdge
from app.graph.reasoning_graph import run_reasoning_pipeline
from app.services.recall import _confidence_decay

logger = logging.getLogger(__name__)


def _extract_search_keywords(query: str) -> list[str]:
    """Extract meaningful search keywords from a natural-language query."""
    # Grab multi-word capitalized phrases first (e.g. "Wireless Headphones Pro")
    keywords = re.findall(r'[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*', query)
    # Also grab individual capitalized words longer than 3 chars
    keywords += [w.rstrip("?.,!") for w in query.split() if len(w) > 3 and w[0].isupper()]
    if not keywords:
        keywords = [w for w in query.lower().split() if len(w) > 3]
    return list(set(k.lower() for k in keywords))


def _query_neo4j_graph(query: str, depth: int, user_id: str) -> tuple[list[GraphNode], list[GraphEdge], list[dict]]:
    """Query Neo4j for related subgraph using multi-hop traversal."""
    driver = get_driver()
    nodes = []
    edges = []
    conflicts = []
    seen_nodes = set()
    seen_edges = set()

    if not driver:
        return _query_memory_graph(query, depth, user_id)

    keywords = _extract_search_keywords(query)
    if not keywords:
        return nodes, edges, conflicts

    def _node_label(props: dict, neo4j_labels: list[str] | None = None) -> str:
        """Resolve a human-readable label for any node type."""
        if "Episode" in (neo4j_labels or []):
            return props.get("source", props.get("department", "Episode"))
        return props.get("name", props.get("value", props.get("source", "?")))

    def _node_type(props: dict, neo4j_labels: list[str] | None = None) -> str:
        labels = neo4j_labels or []
        if "Episode" in labels:
            return "Episode"
        return props.get("type", "Entity")

    # Try APOC-based subgraph expansion first
    try:
        with driver.session() as session:
            result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})
                WHERE any(kw IN $keywords WHERE toLower(e.name) CONTAINS kw)
                WITH e LIMIT 10
                CALL apoc.path.subgraphAll(e, {
                    maxLevel: $hops,
                    relationshipFilter: '>|<',
                    labelFilter: '-Episode'
                })
                YIELD nodes AS pathNodes, relationships AS pathRels
                RETURN pathNodes, pathRels
                """,
                keywords=keywords, hops=depth, user_id=user_id,
            )

            for record in result:
                for node in record["pathNodes"]:
                    nid = str(node.element_id)
                    if nid not in seen_nodes:
                        seen_nodes.add(nid)
                        props = dict(node)
                        labels = list(node.labels) if hasattr(node, "labels") else []
                        has_conflict = props.pop("has_conflict", False)
                        label = _node_label(props, labels)
                        ntype = _node_type(props, labels)
                        nodes.append(GraphNode(
                            id=nid,
                            label=label,
                            type=ntype,
                            properties=props,
                            has_conflict=bool(has_conflict),
                            valid_at=props.get("created_at"),
                            source=props.get("source"),
                        ))
                        if has_conflict:
                            conflicts.append({
                                "node_id": nid,
                                "entity": label,
                                "message": f"Conflicting data detected for {label}",
                            })

                for rel in record["pathRels"]:
                    eid = str(rel.element_id)
                    if eid not in seen_edges:
                        seen_edges.add(eid)
                        props = dict(rel)
                        edges.append(GraphEdge(
                            id=eid,
                            source=str(rel.start_node.element_id),
                            target=str(rel.end_node.element_id),
                            label=props.get("type", rel.type),
                            properties=props,
                        ))
    except Exception as e:
        logger.debug("APOC subgraph query failed: %s", e)

    # Fallback: simpler query without APOC — skip MENTIONED_IN to avoid Episode noise
    if not nodes:
        with driver.session() as session:
            result = session.run(
                """
                MATCH (e:Entity {user_id: $user_id})
                WHERE any(kw IN $keywords WHERE toLower(e.name) CONTAINS kw)
                WITH e LIMIT 10
                OPTIONAL MATCH path = (e)-[*1..%d]-(connected)
                WHERE NONE(r IN relationships(path) WHERE type(r) = 'MENTIONED_IN')
                  AND NOT connected:Episode
                WITH e, connected, relationships(path) as rels
                RETURN e, connected, rels
                """ % min(depth, 3),
                keywords=keywords, user_id=user_id,
            )

            for record in result:
                e = record["e"]
                eid = str(e.element_id)
                if eid not in seen_nodes:
                    seen_nodes.add(eid)
                    props = dict(e)
                    labels = list(e.labels) if hasattr(e, "labels") else []
                    has_conflict = props.pop("has_conflict", False)
                    label = _node_label(props, labels)
                    ntype = _node_type(props, labels)
                    nodes.append(GraphNode(
                        id=eid,
                        label=label,
                        type=ntype,
                        properties=props,
                        has_conflict=bool(has_conflict),
                        valid_at=props.get("created_at"),
                        source=props.get("source"),
                    ))

                if record["connected"]:
                    c = record["connected"]
                    cid = str(c.element_id)
                    if cid not in seen_nodes:
                        seen_nodes.add(cid)
                        cprops = dict(c)
                        clabels = list(c.labels) if hasattr(c, "labels") else []
                        c_conflict = cprops.pop("has_conflict", False)
                        clabel = _node_label(cprops, clabels)
                        ctype = _node_type(cprops, clabels)
                        nodes.append(GraphNode(
                            id=cid,
                            label=clabel,
                            type=ctype,
                            properties=cprops,
                            has_conflict=bool(c_conflict),
                            valid_at=cprops.get("created_at"),
                            source=cprops.get("source"),
                        ))

                if record["rels"]:
                    for rel in record["rels"]:
                        rid = str(rel.element_id)
                        if rid not in seen_edges:
                            seen_edges.add(rid)
                            rprops = dict(rel)
                            edges.append(GraphEdge(
                                id=rid,
                                source=str(rel.start_node.element_id),
                                target=str(rel.end_node.element_id),
                                label=rprops.get("type", rel.type),
                                properties=rprops,
                            ))

    return nodes, edges, conflicts


def _query_memory_graph(query: str, depth: int, user_id: str) -> tuple[list[GraphNode], list[GraphEdge], list[dict]]:
    """Fallback: query in-memory graph store for a specific user."""
    from app.services.ingestion import get_memory_store
    store = get_memory_store(user_id)
    nodes = []
    edges = []
    conflicts = []
    seen = set()

    keywords_lower = _extract_search_keywords(query)

    def _matches(text: str) -> bool:
        text_l = text.lower()
        return any(kw in text_l for kw in keywords_lower)

    for rel in store["relationships"]:
        subject = rel["subject"]
        obj = rel["object"]
        if (_matches(subject) or _matches(obj) or
            _matches(rel.get("source", "")) or
            _matches(rel.get("relation", ""))):

            sid = f"node_{subject.replace(' ', '_').lower()}"
            oid = f"node_{obj.replace(' ', '_').lower()}"

            key = f"{subject}:{rel['relation']}"
            entity_data = store["entities"].get(key, {})
            has_conflict = entity_data.get("has_conflict", False)

            if sid not in seen:
                seen.add(sid)
                nodes.append(GraphNode(
                    id=sid,
                    label=subject,
                    type="Entity",
                    properties={"name": subject},
                    has_conflict=has_conflict,
                    valid_at=rel.get("event_time"),
                    source=rel.get("source"),
                ))
                if has_conflict:
                    conflicts.append({
                        "node_id": sid,
                        "entity": subject,
                        "message": f"Conflicting data detected for {subject}",
                    })

            if oid not in seen:
                seen.add(oid)
                nodes.append(GraphNode(
                    id=oid,
                    label=obj,
                    type="Attribute",
                    properties={"value": obj},
                    has_conflict=False,
                    valid_at=rel.get("event_time"),
                    source=rel.get("source"),
                ))

            eid = f"edge_{uuid.uuid4().hex[:8]}"
            edges.append(GraphEdge(
                id=eid,
                source=sid,
                target=oid,
                label=rel["relation"],
                properties={
                    "source": rel.get("source", ""),
                    "event_time": rel.get("event_time", ""),
                },
            ))

    return nodes, edges, conflicts


def reason(request: ReasonRequest, user_id: str) -> ReasonResponse:
    """Execute a reasoning query across the knowledge graph."""
    nodes, edges, conflicts = _query_neo4j_graph(request.query, request.depth, user_id)

    # Run LangGraph pipeline for enhanced reasoning
    try:
        pipeline_result = run_reasoning_pipeline(request.query, request.depth, user_id)
    except Exception as e:
        logger.warning("LangGraph pipeline failed: %s", e)
        pipeline_result = {"paths_explored": [], "conflicts": [], "answer": "", "confidence": 0.0}

    # Build reasoning path narrative from graph traversal
    reasoning_path = []
    if nodes:
        reasoning_path.append(f"Found {len(nodes)} entities related to '{request.query}'")
        for edge in edges:
            src = next((n.label for n in nodes if n.id == edge.source), "?")
            tgt = next((n.label for n in nodes if n.id == edge.target), "?")
            reasoning_path.append(f"{src} --[{edge.label}]--> {tgt}")

    # Append LangGraph pipeline reasoning paths
    pipeline_paths = pipeline_result.get("paths_explored", [])
    if pipeline_paths:
        reasoning_path.append("--- LangGraph Pipeline ---")
        for path in pipeline_paths:
            if path not in reasoning_path:
                reasoning_path.append(path)

    # Merge conflicts from both sources
    pipeline_conflicts = pipeline_result.get("conflicts", [])
    for pc in pipeline_conflicts:
        if not any(c.get("entity") == pc.get("entity") for c in conflicts):
            conflicts.append(pc)

    if conflicts:
        reasoning_path.append(f"WARNING: {len(conflicts)} semantic conflict(s) detected")
        for c in conflicts:
            reasoning_path.append(f"  Conflict: {c.get('message', c.get('entity', 'Unknown'))}")

    # Use LangGraph answer if graph traversal produced no nodes
    pipeline_answer = pipeline_result.get("answer", "")
    if conflicts:
        answer = (
            f"Found {len(nodes)} related entities with {len(conflicts)} conflict(s). "
            f"Semantic contradictions detected - review the flagged nodes for data inconsistencies."
        )
    elif nodes:
        answer = (
            f"Traced {len(nodes)} entities across {len(edges)} relationships "
            f"within {request.depth} hops. No conflicts detected."
        )
    elif pipeline_answer and pipeline_answer != "No graph paths found for the given query.":
        answer = pipeline_answer
    else:
        answer = f"No relevant entities found for '{request.query}'. Try ingesting related data first."

    # Compute base confidence with temporal decay weighting
    if nodes and not conflicts:
        # Average decay factor across all nodes' timestamps
        decay_scores = [_confidence_decay(n.valid_at or "") for n in nodes]
        avg_decay = sum(decay_scores) / len(decay_scores)
        confidence = round(0.85 * avg_decay, 3)
    elif conflicts:
        confidence = 0.4
    else:
        confidence = 0.0
    pipeline_confidence = pipeline_result.get("confidence", 0.0)
    if pipeline_confidence > confidence:
        confidence = pipeline_confidence

    return ReasonResponse(
        query=request.query,
        answer=answer,
        confidence=confidence,
        nodes=nodes,
        edges=edges,
        reasoning_path=reasoning_path,
        conflicts=conflicts,
    )
