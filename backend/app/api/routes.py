from fastapi import APIRouter, HTTPException, Query, Depends
from fastapi.responses import PlainTextResponse, JSONResponse
from app.core.auth import get_current_user
from app.models.schemas import (
    IngestRequest, IngestResponse,
    ReasonRequest, ReasonResponse,
    DiffRequest, DiffResponse,
    BulkIngestRequest, BulkIngestResponse,
    StatsResponse,
    WebhookRegister, WebhookResponse,
    EntityCreate, RelationshipCreate, FactCreate,
    RecallRequest, RecallResponse,
    PredictRequest, PredictResponse,
    ExplainRequest, ExplainResponse,
    ResolveRequest, ResolveResponse,
)
from app.services.ingestion import ingest, ingest_batch
from app.services.reasoning import reason
from app.services.temporal import diff
from app.services.stats import get_stats
from app.services.export import export_graph_json, export_timeline_csv
from app.services.recall import recall
from app.services.predict import predict
from app.services.explain import explain
from app.services.graph_management import (
    create_entity, list_entities, get_entity,
    create_relationship, create_fact, resolve_conflict,
)
from app.services.webhooks import (
    register_webhook, list_webhooks, delete_webhook, fire_conflict_webhooks,
)

router = APIRouter()


# ─── Public ───────────────────────────────────────────────────────────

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


# ─── Ingestion ────────────────────────────────────────────────────────

@router.post("/ingest", response_model=IngestResponse)
async def ingest_knowledge(request: IngestRequest, user_id: str = Depends(get_current_user)):
    try:
        result = ingest(request, user_id)
        if result.conflicts_detected:
            await fire_conflict_webhooks(result.conflicts_detected)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ingest/bulk", response_model=BulkIngestResponse)
async def bulk_ingest(request: BulkIngestRequest, user_id: str = Depends(get_current_user)):
    try:
        result = ingest_batch(request.documents, user_id)

        if result["conflicts"]:
            await fire_conflict_webhooks(result["conflicts"])

        return BulkIngestResponse(
            status="bulk_ingested",
            documents_processed=result["documents_processed"],
            total_entities=result["total_entities"],
            total_relationships=result["total_relationships"],
            total_conflicts=result["total_conflicts"],
            results=[],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Reasoning ────────────────────────────────────────────────────────

@router.post("/reason", response_model=ReasonResponse)
async def reason_query(request: ReasonRequest, user_id: str = Depends(get_current_user)):
    try:
        return reason(request, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Temporal ─────────────────────────────────────────────────────────

@router.post("/diff", response_model=DiffResponse)
async def temporal_diff(request: DiffRequest, user_id: str = Depends(get_current_user)):
    try:
        return diff(request, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Stats & Export ───────────────────────────────────────────────────

@router.get("/stats", response_model=StatsResponse)
async def stats(user_id: str = Depends(get_current_user)):
    try:
        return get_stats(user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/graph")
async def export_graph(user_id: str = Depends(get_current_user)):
    try:
        data = export_graph_json(user_id)
        return JSONResponse(content=data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/export/timeline")
async def export_timeline(
    entity_id: str = Query(...),
    start_date: str = Query(default="2025-01-01"),
    end_date: str = Query(default="2026-12-31"),
    format: str = Query(default="csv"),
    user_id: str = Depends(get_current_user),
):
    try:
        if format == "csv":
            csv_data = export_timeline_csv(entity_id, start_date, end_date, user_id)
            return PlainTextResponse(
                content=csv_data,
                media_type="text/csv",
                headers={
                    "Content-Disposition": f"attachment; filename={entity_id.replace(' ', '_')}_timeline.csv"
                },
            )
        else:
            result = diff(DiffRequest(entity_id=entity_id, start_date=start_date, end_date=end_date), user_id)
            return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Seed ─────────────────────────────────────────────────────────────

@router.post("/seed")
async def seed_demo_data(user_id: str = Depends(get_current_user)):
    """Seed the graph with a realistic supply-chain dataset that exercises
    every relationship type and triggers cross-department conflicts."""
    demo_data = [
        # ── Status conflicts ─────────────────────────────────────────
        {"source": "warehouse_log_q3.csv", "content": "Wireless Headphones Pro status is now In Stock after restocking.",
         "metadata": {"department": "Logistics", "event_date": "2025-09-10"}},
        {"source": "sales_report_q4.csv", "content": "Wireless Headphones Pro status is now Backordered due to demand spike.",
         "metadata": {"department": "Sales", "event_date": "2025-09-10"}},

        {"source": "vendor_update_aug.csv", "content": "Carbon Fiber Bike Frame status is now Available for Q4 shipment.",
         "metadata": {"department": "Product", "event_date": "2025-08-22"}},
        {"source": "qa_recall_sep.csv", "content": "Carbon Fiber Bike Frame status is now Recalled due to stress fracture defect.",
         "metadata": {"department": "Quality", "event_date": "2025-09-15"}},

        # ── Lead time conflicts ──────────────────────────────────────
        {"source": "supplier_contract_globaltech.csv", "content": "Smart Thermostat V2 delivery lead time is 7 days from Globaltech.",
         "metadata": {"department": "Procurement", "event_date": "2025-07-01"}},
        {"source": "logistics_actual_oct.csv", "content": "Smart Thermostat V2 delivery lead time is 18 days due to customs delays.",
         "metadata": {"department": "Logistics", "event_date": "2025-10-05"}},

        {"source": "shipping_estimate_q2.csv", "content": "Running Shoes Elite delivery lead time is 3 days via express.",
         "metadata": {"department": "Logistics", "event_date": "2025-06-15"}},
        {"source": "dispatch_log_jul.csv", "content": "Running Shoes Elite delivery lead time is 12 days after carrier switch.",
         "metadata": {"department": "Logistics", "event_date": "2025-07-20"}},

        # ── Price conflicts ──────────────────────────────────────────
        {"source": "pricing_sheet_q3.csv", "content": "Organic Protein Powder price set at $49 USD retail.",
         "metadata": {"department": "Finance", "event_date": "2025-08-01"}},
        {"source": "marketplace_listing_sep.csv", "content": "Organic Protein Powder price is $32 USD on discount marketplace.",
         "metadata": {"department": "Sales", "event_date": "2025-09-20"}},

        # ── Assignment relationships ─────────────────────────────────
        {"source": "hr_roster_q3.csv", "content": "Marcus Rivera assigned to Project Falcon as Supply Chain Lead.",
         "metadata": {"department": "HR", "event_date": "2025-07-15"}},
        {"source": "hr_reorg_oct.csv", "content": "Elena Vasquez assigned to Project Falcon as Supply Chain Lead.",
         "metadata": {"department": "HR", "event_date": "2025-10-01"}},

        {"source": "team_allocation.csv", "content": "Priya Sharma assigned to Warehouse Automation as Tech Architect.",
         "metadata": {"department": "HR", "event_date": "2025-08-10"}},

        # ── Dependency chains ────────────────────────────────────────
        {"source": "product_roadmap_q4.csv", "content": "Project Falcon depends on Smart Thermostat V2 sensor integration.",
         "metadata": {"department": "Engineering", "event_date": "2025-09-01"}},
        {"source": "engineering_spec_nov.csv", "content": "Warehouse Automation depends on Project Falcon for inventory API.",
         "metadata": {"department": "Engineering", "event_date": "2025-11-10"}},
        {"source": "infra_plan_dec.csv", "content": "Customer Portal V3 depends on Warehouse Automation for stock data.",
         "metadata": {"department": "Engineering", "event_date": "2025-12-01"}},

        # ── Supplier relationships ───────────────────────────────────
        {"source": "vendor_directory_2025.csv", "content": "Shenzhen Microtech supplies Smart Thermostat V2 circuit boards.",
         "metadata": {"department": "Procurement", "event_date": "2025-06-01"}},
        {"source": "contract_renewal_oct.csv", "content": "Bavaria Carbon Works supplies Carbon Fiber Bike Frame raw material.",
         "metadata": {"department": "Procurement", "event_date": "2025-10-15"}},
        {"source": "supplier_onboard_aug.csv", "content": "Oregon Nutrition Labs supplies Organic Protein Powder base formula.",
         "metadata": {"department": "Procurement", "event_date": "2025-08-05"}},
        {"source": "logistics_vendor.csv", "content": "Fasttrack Logistics delivers Running Shoes Elite to West Coast.",
         "metadata": {"department": "Logistics", "event_date": "2025-06-20"}},

        # ── Purchase transactions ────────────────────────────────────
        {"source": "enterprise_deal_q3.csv", "content": "Meridian Health Group purchased Organic Protein Powder for $12400 USD.",
         "metadata": {"department": "Sales", "event_date": "2025-08-28"}},
        {"source": "retail_order_sep.csv", "content": "Jessica Thornton purchased Running Shoes Elite for $189 USD.",
         "metadata": {"department": "Sales", "event_date": "2025-09-03"}},
        {"source": "b2b_order_oct.csv", "content": "Apex Fitness Corp purchased Carbon Fiber Bike Frame for $34000 USD.",
         "metadata": {"department": "Sales", "event_date": "2025-10-12"}},
        {"source": "bulk_po_nov.csv", "content": "Northwind Traders purchased Smart Thermostat V2 for $8750 USD.",
         "metadata": {"department": "Sales", "event_date": "2025-11-05"}},

        # ── Approval / sign-off ──────────────────────────────────────
        {"source": "budget_approval_q3.csv", "content": "Project Falcon budget approved at $1.8M for FY2026.",
         "metadata": {"department": "Finance", "event_date": "2025-09-01"}},
        {"source": "exec_signoff_oct.csv", "content": "Warehouse Automation approved by Board for $3.2M investment.",
         "metadata": {"department": "Finance", "event_date": "2025-10-20"}},

        # ── Deadline tracking ────────────────────────────────────────
        {"source": "pm_schedule_q4.csv", "content": "Project Falcon deadline is due by March 2026.",
         "metadata": {"department": "Product", "event_date": "2025-10-01"}},
        {"source": "exec_update_dec.csv", "content": "Warehouse Automation deadline due by June 2026.",
         "metadata": {"department": "Product", "event_date": "2025-12-15"}},

        # ── More status changes (temporal drift) ─────────────────────
        {"source": "inventory_jan.csv", "content": "Running Shoes Elite status is now Active in all regions.",
         "metadata": {"department": "Product", "event_date": "2025-06-01"}},
        {"source": "compliance_nov.csv", "content": "Running Shoes Elite status is now Discontinued in EU market.",
         "metadata": {"department": "Compliance", "event_date": "2025-11-20"}},

        {"source": "launch_announcement.csv", "content": "Customer Portal V3 status is now In Development.",
         "metadata": {"department": "Engineering", "event_date": "2025-11-01"}},
        {"source": "board_review_dec.csv", "content": "Customer Portal V3 status is now On Hold pending budget review.",
         "metadata": {"department": "Finance", "event_date": "2025-12-18"}},

        # ── Cross-department lead time conflicts ─────────────────────
        {"source": "procurement_forecast.csv", "content": "Carbon Fiber Bike Frame delivery lead time is 21 days from Bavaria.",
         "metadata": {"department": "Procurement", "event_date": "2025-09-01"}},
        {"source": "sales_promise_oct.csv", "content": "Carbon Fiber Bike Frame delivery lead time is 10 days promised to client.",
         "metadata": {"department": "Sales", "event_date": "2025-10-08"}},

        # ── Additional supplier & quality docs ───────────────────────
        {"source": "new_vendor_eval.csv", "content": "Taiwan Semiconductor provides Smart Thermostat V2 wifi modules.",
         "metadata": {"department": "Engineering", "event_date": "2025-07-10"}},
        {"source": "returns_log_q4.csv", "content": "Wireless Headphones Pro has quality rating of 87% pass rate.",
         "metadata": {"department": "Quality", "event_date": "2025-12-01"}},
        {"source": "annual_review.csv", "content": "Smart Thermostat V2 has quality rating of 96% pass rate.",
         "metadata": {"department": "Quality", "event_date": "2025-12-10"}},

        # ── Enterprise purchases with conflicting pricing ────────────
        {"source": "quote_globalmart.csv", "content": "Wireless Headphones Pro price is $79 USD wholesale.",
         "metadata": {"department": "Sales", "event_date": "2025-10-01"}},
        {"source": "retail_pricing_nov.csv", "content": "Wireless Headphones Pro price is $129 USD retail MSRP.",
         "metadata": {"department": "Finance", "event_date": "2025-11-01"}},

        # ── Final dependency to create a deep chain ──────────────────
        {"source": "integration_spec.csv", "content": "Customer Portal V3 depends on Project Falcon for auth module.",
         "metadata": {"department": "Engineering", "event_date": "2025-12-05"}},
    ]

    try:
        docs = [IngestRequest(**item) for item in demo_data]
        result = ingest_batch(docs, user_id)

        if result["conflicts"]:
            await fire_conflict_webhooks(result["conflicts"])

        return {
            "status": "seeded",
            "documents_processed": result["documents_processed"],
            "total_conflicts_detected": result["total_conflicts"],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Webhooks ─────────────────────────────────────────────────────────

@router.post("/webhooks", response_model=WebhookResponse)
async def register_webhook_route(request: WebhookRegister, user_id: str = Depends(get_current_user)):
    result = register_webhook(request.url, request.events)
    return WebhookResponse(**result)


@router.get("/webhooks")
async def list_webhooks_route(user_id: str = Depends(get_current_user)):
    return list_webhooks()


@router.delete("/webhooks/{webhook_id}")
async def delete_webhook_route(webhook_id: str, user_id: str = Depends(get_current_user)):
    if delete_webhook(webhook_id):
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="Webhook not found")


# ─── Graph Management ────────────────────────────────────────────────

@router.post("/entities")
async def create_entity_route(entity: EntityCreate, user_id: str = Depends(get_current_user)):
    try:
        return create_entity(entity, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entities")
async def list_entities_route(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=200),
    user_id: str = Depends(get_current_user),
):
    try:
        return list_entities(user_id, page, limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/entities/{entity_id}")
async def get_entity_route(entity_id: str, user_id: str = Depends(get_current_user)):
    try:
        result = get_entity(entity_id, user_id)
        if "error" in result:
            raise HTTPException(status_code=404, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/relationships")
async def create_relationship_route(rel: RelationshipCreate, user_id: str = Depends(get_current_user)):
    try:
        return create_relationship(rel, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/facts")
async def create_fact_route(fact: FactCreate, user_id: str = Depends(get_current_user)):
    try:
        return create_fact(fact, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Conflict Resolution ────────────────────────────────────────────

@router.post("/resolve", response_model=ResolveResponse)
async def resolve_conflict_route(request: ResolveRequest, user_id: str = Depends(get_current_user)):
    try:
        return resolve_conflict(request, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Memory Sync ──────────────────────────────────────────────────────

@router.post("/recall", response_model=RecallResponse)
async def recall_route(request: RecallRequest, user_id: str = Depends(get_current_user)):
    try:
        return recall(request, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Inference ────────────────────────────────────────────────────────

@router.post("/predict", response_model=PredictResponse)
async def predict_route(request: PredictRequest, user_id: str = Depends(get_current_user)):
    try:
        return predict(request, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/explain", response_model=ExplainResponse)
async def explain_route(request: ExplainRequest, user_id: str = Depends(get_current_user)):
    try:
        return explain(request, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
