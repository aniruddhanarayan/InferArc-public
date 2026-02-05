from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    IngestRequest, IngestResponse,
    ReasonRequest, ReasonResponse,
    DiffRequest, DiffResponse,
)
from app.services.ingestion import ingest
from app.services.reasoning import reason
from app.services.temporal import diff

router = APIRouter()


@router.get("/health")
async def health_check():
    from app.core.database import get_driver
    driver = get_driver()
    neo4j_status = "connected" if driver else "unavailable (using in-memory)"
    return {
        "status": "healthy",
        "service": "Cognigraph API",
        "neo4j": neo4j_status,
    }


@router.post("/ingest", response_model=IngestResponse)
async def ingest_knowledge(request: IngestRequest):
    try:
        return ingest(request)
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
    for item in demo_data:
        req = IngestRequest(**item)
        res = ingest(req)
        results.append({
            "source": item["source"],
            "entities": res.entities_extracted,
            "relationships": res.relationships_created,
            "conflicts": len(res.conflicts_detected),
        })

    total_conflicts = sum(r["conflicts"] for r in results)
    return {
        "status": "seeded",
        "documents_processed": len(results),
        "total_conflicts_detected": total_conflicts,
        "details": results,
    }
