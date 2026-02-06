from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import PlainTextResponse, JSONResponse
from app.models.schemas import (
    IngestRequest, IngestResponse,
    ReasonRequest, ReasonResponse,
    DiffRequest, DiffResponse,
    BulkIngestRequest, BulkIngestResponse,
    StatsResponse,
    WebhookRegister, WebhookResponse,
)
from app.services.ingestion import ingest
from app.services.reasoning import reason
from app.services.temporal import diff
from app.services.stats import get_stats
from app.services.export import export_graph_json, export_timeline_csv
from app.services.webhooks import (
    register_webhook, list_webhooks, delete_webhook, fire_conflict_webhooks,
)

router = APIRouter()


@router.get("/health")
async def health_check():
    from app.core.database import get_driver
    driver = get_driver()
    neo4j_status = "connected" if driver else "unavailable (using in-memory)"
    return {
        "status": "healthy",
        "service": "Inferarc API",
        "neo4j": neo4j_status,
    }


@router.post("/ingest", response_model=IngestResponse)
async def ingest_knowledge(request: IngestRequest):
    try:
        result = ingest(request)
        if result.conflicts_detected:
            await fire_conflict_webhooks(result.conflicts_detected)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ingest/bulk", response_model=BulkIngestResponse)
async def bulk_ingest(request: BulkIngestRequest):
    try:
        results = []
        all_conflicts: list[dict] = []
        for doc in request.documents:
            res = ingest(doc)
            results.append(res)
            all_conflicts.extend(res.conflicts_detected)

        if all_conflicts:
            await fire_conflict_webhooks(all_conflicts)

        return BulkIngestResponse(
            status="bulk_ingested",
            documents_processed=len(results),
            total_entities=sum(r.entities_extracted for r in results),
            total_relationships=sum(r.relationships_created for r in results),
            total_conflicts=len(all_conflicts),
            results=results,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reason", response_model=ReasonResponse)
async def reason_query(request: ReasonRequest):
    try:
        return reason(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/diff", response_model=DiffResponse)
async def temporal_diff(request: DiffRequest):
    try:
        return diff(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats", response_model=StatsResponse)
async def stats():
    try:
        return get_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/graph")
async def export_graph():
    try:
        data = export_graph_json()
        return JSONResponse(content=data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/timeline")
async def export_timeline(
    entity_id: str = Query(...),
    start_date: str = Query(default="2025-01-01"),
    end_date: str = Query(default="2026-12-31"),
    format: str = Query(default="csv"),
):
    try:
        if format == "csv":
            csv_data = export_timeline_csv(entity_id, start_date, end_date)
            return PlainTextResponse(
                content=csv_data,
                media_type="text/csv",
                headers={
                    "Content-Disposition": f"attachment; filename={entity_id.replace(' ', '_')}_timeline.csv"
                },
            )
        else:
            result = diff(DiffRequest(entity_id=entity_id, start_date=start_date, end_date=end_date))
            return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/webhooks", response_model=WebhookResponse)
async def register_webhook_route(request: WebhookRegister):
    result = register_webhook(request.url, request.events)
    return WebhookResponse(**result)


@router.get("/webhooks")
async def list_webhooks_route():
    return list_webhooks()


@router.delete("/webhooks/{webhook_id}")
async def delete_webhook_route(webhook_id: str):
    if delete_webhook(webhook_id):
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="Webhook not found")


@router.post("/seed")
async def seed_demo_data():
    """Seed the graph with demo data for the Decision Audit use case."""
    demo_data = [
        {
            "source": "engineering_spec_v3.pdf",
            "content": "Feature Alpha status is now Deprecated as of Q4 review.",
            "metadata": {"department": "Engineering", "event_date": "2025-11-15"},
        },
        {
            "source": "sales_playbook_q1.pdf",
            "content": "Feature Alpha is Available for all Enterprise clients.",
            "metadata": {"department": "Sales", "event_date": "2026-02-01"},
        },
        {
            "source": "logistics_update.pdf",
            "content": "Supplier Nexus delivery lead time is now 14 days.",
            "metadata": {"department": "Logistics", "event_date": "2025-09-20"},
        },
        {
            "source": "procurement_memo.pdf",
            "content": "Supplier Nexus delivery lead time is now 21 days due to port delays.",
            "metadata": {"department": "Procurement", "event_date": "2026-01-10"},
        },
        {
            "source": "product_roadmap.pdf",
            "content": "Project Orion depends on Feature Alpha for Q2 launch.",
            "metadata": {"department": "Product", "event_date": "2026-01-20"},
        },
        {
            "source": "hr_announcement.pdf",
            "content": "Sarah Chen assigned to Project Orion as Tech Lead.",
            "metadata": {"department": "HR", "event_date": "2025-12-01"},
        },
        {
            "source": "finance_report.pdf",
            "content": "Project Orion budget approved at $2.4M for FY2026.",
            "metadata": {"department": "Finance", "event_date": "2025-10-15"},
        },
        {
            "source": "vendor_contract.pdf",
            "content": "Acme Corp supplies raw materials for Production Line B.",
            "metadata": {"department": "Procurement", "event_date": "2025-08-01"},
        },
        {
            "source": "quality_report.pdf",
            "content": "Production Line B has quality rating of 94% pass rate.",
            "metadata": {"department": "Quality", "event_date": "2025-12-20"},
        },
        {
            "source": "customer_feedback.pdf",
            "content": "Enterprise client Globex Corp purchased Premium Tier subscription.",
            "metadata": {"department": "Sales", "event_date": "2026-01-05"},
        },
    ]

    results = []
    all_conflicts: list[dict] = []
    for item in demo_data:
        req = IngestRequest(**item)
        res = ingest(req)
        results.append({
            "source": item["source"],
            "entities": res.entities_extracted,
            "relationships": res.relationships_created,
            "conflicts": len(res.conflicts_detected),
        })
        all_conflicts.extend(res.conflicts_detected)

    if all_conflicts:
        await fire_conflict_webhooks(all_conflicts)

    total_conflicts = sum(r["conflicts"] for r in results)
    return {
        "status": "seeded",
        "documents_processed": len(results),
        "total_conflicts_detected": total_conflicts,
        "details": results,
    }
