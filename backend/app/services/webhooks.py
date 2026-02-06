import uuid
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

# In-memory webhook registry
_webhooks: dict[str, dict] = {}


def register_webhook(url: str, events: list[str]) -> dict:
    webhook_id = str(uuid.uuid4())[:8]
    _webhooks[webhook_id] = {
        "id": webhook_id,
        "url": url,
        "events": events,
        "created_at": datetime.now().isoformat(),
        "status": "active",
    }
    return _webhooks[webhook_id]


def list_webhooks() -> list[dict]:
    return list(_webhooks.values())


def delete_webhook(webhook_id: str) -> bool:
    return _webhooks.pop(webhook_id, None) is not None


async def fire_conflict_webhooks(conflicts: list[dict]):
    """Fire webhooks for conflict_detected events."""
    if not conflicts or not _webhooks:
        return
    try:
        import httpx
    except ImportError:
        logger.warning("httpx not installed, cannot fire webhooks")
        return

    for wh in _webhooks.values():
        if "conflict_detected" in wh["events"] and wh["status"] == "active":
            try:
                async with httpx.AsyncClient() as client:
                    await client.post(
                        wh["url"],
                        json={
                            "event": "conflict_detected",
                            "timestamp": datetime.now().isoformat(),
                            "conflicts": conflicts,
                        },
                        timeout=5.0,
                    )
                    logger.info("Webhook %s fired to %s", wh["id"], wh["url"])
            except Exception as e:
                logger.warning("Webhook %s failed: %s", wh["id"], e)
