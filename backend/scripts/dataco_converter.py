"""
DataCo SMART Supply Chain → Inferarc Bulk Ingest Converter
==========================================================

Downloads (or reads a local copy of) the DataCo SMART Supply Chain CSV and
converts rows into natural-language documents that Inferarc's triplet
extraction engine can parse.

Dataset: https://www.kaggle.com/datasets/shashwatwork/dataco-smart-supply-chain-for-big-data-analysis

Usage
-----
1. Download "DataCoSupplyChainDataset.csv" from the Kaggle link above and
   place it in this directory (backend/scripts/).

2. Run the script:
       python scripts/dataco_converter.py                 # writes JSON file
       python scripts/dataco_converter.py --post           # writes JSON + POSTs to API
       python scripts/dataco_converter.py --limit 200      # only convert first 200 rows
       python scripts/dataco_converter.py --seed            # replace /api/seed demo data

3. The output file  `inferarc_bulk_payload.json`  can also be used with curl:
       curl -X POST http://localhost:8000/api/ingest/bulk \
            -H "Content-Type: application/json" \
            -d @scripts/inferarc_bulk_payload.json
"""

import csv
import json
import random
import argparse
import sys
from pathlib import Path
from datetime import datetime

# ── Config ──────────────────────────────────────────────────────────────────
CSV_FILENAME = "DataCoSupplyChainDataset.csv"
OUTPUT_FILENAME = "inferarc_bulk_payload.json"
API_URL = "http://localhost:8000/api/ingest/bulk"
DEFAULT_LIMIT = 500  # sensible default; the full CSV has 180K+ rows

# Department mapping: DataCo category → Inferarc department
CATEGORY_TO_DEPT = {
    "Cleats": "Product",
    "Men's Footwear": "Product",
    "Women's Apparel": "Product",
    "Women's Footwear": "Product",
    "Men's Apparel": "Product",
    "Indoor/Outdoor Games": "Product",
    "Fishing": "Product",
    "Camping & Hiking": "Product",
    "Cardio Equipment": "Product",
    "Water Sports": "Product",
    "Shop By Sport": "Product",
    "Electronics": "Engineering",
    "Fan Shop": "Sales",
    "Golf": "Product",
    "Accessories": "Product",
    "Boxing & MMA": "Product",
    "Tennis & Racquet": "Product",
    "Basketball": "Product",
    "Soccer": "Product",
    "Hockey": "Product",
    "Lacrosse": "Product",
    "Hunting & Shooting": "Product",
    "Strength Training": "Product",
    "Trade-In": "Finance",
    "As Seen on  TV!": "Sales",
    "DVDs": "Sales",
    "Health and Beauty": "Product",
    "Pet Supplies": "Product",
    "Baby": "Product",
    "Toys": "Product",
    "Garden": "Product",
    "Music": "Product",
    "CDs": "Sales",
    "Book Club": "Sales",
    "Technology": "Engineering",
    "Computers": "Engineering",
    "Cameras": "Engineering",
    "Video Games": "Product",
}

SHIPPING_MODE_DEPT = {
    "Standard Class": "Logistics",
    "Second Class": "Logistics",
    "First Class": "Logistics",
    "Same Day": "Logistics",
}


def title_case_entity(name: str) -> str:
    """Ensure entity names are Title Case so the regex can pick them up."""
    return " ".join(w.capitalize() for w in name.strip().split())


def parse_date(raw: str) -> str:
    """Try common date formats and return YYYY-MM-DD."""
    for fmt in ("%m/%d/%Y %H:%M", "%Y-%m-%d %H:%M:%S", "%m/%d/%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(raw.strip(), fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return datetime.now().strftime("%Y-%m-%d")


def row_to_documents(row: dict, idx: int) -> list[dict]:
    """
    Convert one CSV row into 1-3 natural-language documents that Inferarc's
    _extract_triplets() will parse into typed relationships.

    Each document targets a specific relationship keyword so the engine
    creates the correct triplet type (HAS_STATUS, HAS_LEAD_TIME, etc.).
    """
    docs = []
    order_id = row.get("Order Id", row.get("order_id", str(idx)))
    product = title_case_entity(row.get("Product Name", row.get("product_name", f"Product {idx}")))
    category = row.get("Category Name", row.get("category_name", "General"))
    status = row.get("Order Status", row.get("order_status", ""))
    ship_days = row.get("Days for shipping (real)", row.get("days_for_shipping_real", ""))
    sched_days = row.get("Days for shipment (scheduled)", row.get("days_for_shipment_scheduled", ""))
    ship_mode = row.get("Shipping Mode", row.get("shipping_mode", "Standard Class"))
    customer = title_case_entity(row.get("Customer Full Name", row.get("customer_full_name", f"Customer {idx}")))
    market = row.get("Market", row.get("market", ""))
    region = row.get("Order Region", row.get("order_region", ""))
    order_date = row.get("order date (DateOrders)", row.get("order_date", ""))
    late_risk = row.get("Late_delivery_risk", row.get("late_delivery_risk", "0"))
    price = row.get("Order Item Total", row.get("order_item_total", ""))
    supplier = title_case_entity(row.get("Department Name", row.get("department_name", f"Dept {category}")))

    event_date = parse_date(order_date) if order_date else datetime.now().strftime("%Y-%m-%d")
    dept = CATEGORY_TO_DEPT.get(category, "Operations")
    source_base = f"dataco_order_{order_id}"

    # ── Doc 1: Order status (triggers HAS_STATUS) ──
    if status:
        status_text = title_case_entity(status)
        docs.append({
            "source": f"{source_base}_status.csv",
            "content": f"{product} status is now {status_text} for order {order_id}.",
            "metadata": {"department": "Sales", "event_date": event_date},
        })

    # ── Doc 2: Shipping lead time (triggers HAS_LEAD_TIME) ──
    if ship_days:
        try:
            days = int(float(ship_days))
            docs.append({
                "source": f"{source_base}_shipping.csv",
                "content": f"{product} delivery lead time is {days} days via {title_case_entity(ship_mode)}.",
                "metadata": {"department": "Logistics", "event_date": event_date},
            })
        except ValueError:
            pass

    # ── Doc 3: Customer purchase (triggers PURCHASED) ──
    if customer and price:
        try:
            amt = f"${float(price):.2f} USD"
            docs.append({
                "source": f"{source_base}_purchase.csv",
                "content": f"{customer} purchased {product} for {amt}.",
                "metadata": {"department": "Finance", "event_date": event_date},
            })
        except ValueError:
            pass

    # ── Doc 4 (occasional): Late delivery conflict seed ──
    if str(late_risk) == "1" and sched_days and ship_days:
        try:
            sched = int(float(sched_days))
            actual = int(float(ship_days))
            if actual > sched:
                docs.append({
                    "source": f"{source_base}_delay.csv",
                    "content": (
                        f"{product} delivery lead time is {sched} days per schedule, "
                        f"but actual delivery took {actual} days."
                    ),
                    "metadata": {"department": "Procurement", "event_date": event_date},
                })
        except ValueError:
            pass

    # ── Doc 5 (occasional): Supplier relationship (triggers SUPPLIES) ──
    if supplier and random.random() < 0.3:
        docs.append({
            "source": f"{source_base}_supplier.csv",
            "content": f"{supplier} supplies {product} to {title_case_entity(region or market or 'Global')} region.",
            "metadata": {"department": "Procurement", "event_date": event_date},
        })

    return docs


def convert_csv(csv_path: Path, limit: int) -> list[dict]:
    """Read CSV and return a list of Inferarc IngestRequest dicts."""
    documents: list[dict] = []

    with open(csv_path, encoding="utf-8", errors="replace") as f:
        reader = csv.DictReader(f)
        for idx, row in enumerate(reader):
            if idx >= limit:
                break
            docs = row_to_documents(row, idx)
            documents.extend(docs)

    return documents


def write_payload(documents: list[dict], output_path: Path):
    """Write the bulk ingest JSON payload."""
    payload = {"documents": documents}
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
    print(f"Wrote {len(documents)} documents to {output_path}")


def post_to_api(documents: list[dict], api_url: str, batch_size: int = 50):
    """POST documents to the bulk ingest endpoint in batches."""
    try:
        import httpx
    except ImportError:
        print("httpx not installed. Install with: pip install httpx")
        sys.exit(1)

    total = len(documents)
    ingested = 0
    conflicts = 0

    for i in range(0, total, batch_size):
        batch = documents[i : i + batch_size]
        payload = {"documents": batch}

        try:
            resp = httpx.post(api_url, json=payload, timeout=60.0)
            resp.raise_for_status()
            data = resp.json()
            ingested += data.get("documents_processed", 0)
            conflicts += data.get("total_conflicts", 0)
            print(f"  Batch {i // batch_size + 1}: "
                  f"{data.get('documents_processed', 0)} docs, "
                  f"{data.get('total_conflicts', 0)} conflicts")
        except Exception as e:
            print(f"  Batch {i // batch_size + 1}: ERROR — {e}")

    print(f"\nDone! Ingested {ingested}/{total} documents, {conflicts} conflicts detected.")


def main():
    parser = argparse.ArgumentParser(
        description="Convert DataCo Supply Chain CSV → Inferarc bulk ingest payload"
    )
    parser.add_argument(
        "--csv",
        type=str,
        default=CSV_FILENAME,
        help=f"Path to the DataCo CSV (default: {CSV_FILENAME})",
    )
    parser.add_argument(
        "--output",
        type=str,
        default=OUTPUT_FILENAME,
        help=f"Output JSON file (default: {OUTPUT_FILENAME})",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=DEFAULT_LIMIT,
        help=f"Max CSV rows to convert (default: {DEFAULT_LIMIT})",
    )
    parser.add_argument(
        "--post",
        action="store_true",
        help="Also POST the payload to the Inferarc API",
    )
    parser.add_argument(
        "--api-url",
        type=str,
        default=API_URL,
        help=f"Bulk ingest API URL (default: {API_URL})",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=50,
        help="Batch size for API POST requests (default: 50)",
    )
    parser.add_argument(
        "--seed",
        action="store_true",
        help="Generate a small curated seed dataset (no CSV needed)",
    )
    args = parser.parse_args()

    if args.seed:
        documents = generate_seed_data()
    else:
        csv_path = Path(__file__).parent / args.csv if not Path(args.csv).is_absolute() else Path(args.csv)
        if not csv_path.exists():
            print(f"CSV not found: {csv_path}")
            print(f"Download it from: https://www.kaggle.com/datasets/shashwatwork/dataco-smart-supply-chain-for-big-data-analysis")
            print(f"Or use --seed to generate a curated sample without the CSV.")
            sys.exit(1)
        documents = convert_csv(csv_path, args.limit)

    output_path = Path(__file__).parent / args.output if not Path(args.output).is_absolute() else Path(args.output)
    write_payload(documents, output_path)

    if args.post:
        print(f"\nPOSTing to {args.api_url} in batches of {args.batch_size}...")
        post_to_api(documents, args.api_url, args.batch_size)


def generate_seed_data() -> list[dict]:
    """
    Generate a curated 40-document seed dataset that demonstrates all of
    Inferarc's relationship types and triggers realistic conflicts.

    No external CSV required — this is self-contained.
    """
    return [
        # ── Supply chain status conflicts ────────────────────────────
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

        # ── Cross-department conflicting lead times ──────────────────
        {"source": "procurement_forecast.csv", "content": "Carbon Fiber Bike Frame delivery lead time is 21 days from Bavaria.",
         "metadata": {"department": "Procurement", "event_date": "2025-09-01"}},
        {"source": "sales_promise_oct.csv", "content": "Carbon Fiber Bike Frame delivery lead time is 10 days promised to client.",
         "metadata": {"department": "Sales", "event_date": "2025-10-08"}},

        # ── Additional supplier & purchase docs ──────────────────────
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


if __name__ == "__main__":
    main()
