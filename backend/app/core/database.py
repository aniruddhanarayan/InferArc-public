from neo4j import GraphDatabase
from app.core.config import get_settings
import logging

logger = logging.getLogger(__name__)

settings = get_settings()

_driver = None
_driver_checked = False


def get_driver():
    global _driver, _driver_checked
    if not _driver_checked:
        _driver_checked = True
        try:
            _driver = GraphDatabase.driver(
                settings.neo4j_uri,
                auth=(settings.neo4j_user, settings.neo4j_password),
            )
            _driver.verify_connectivity()
            logger.info("Connected to Neo4j at %s", settings.neo4j_uri)
        except Exception as e:
            logger.warning("Neo4j not available: %s. Using in-memory fallback.", e)
            _driver = None
    return _driver


def close_driver():
    global _driver, _driver_checked
    if _driver:
        _driver.close()
    _driver = None
    _driver_checked = False


def init_constraints():
    driver = get_driver()
    if not driver:
        return
    with driver.session() as session:
        session.run(
            "CREATE CONSTRAINT entity_id IF NOT EXISTS "
            "FOR (e:Entity) REQUIRE e.entity_id IS UNIQUE"
        )
        session.run(
            "CREATE INDEX entity_name IF NOT EXISTS "
            "FOR (e:Entity) ON (e.name)"
        )
        session.run(
            "CREATE INDEX episode_time IF NOT EXISTS "
            "FOR (ep:Episode) ON (ep.event_time)"
        )
        session.run(
            "CREATE INDEX entity_user IF NOT EXISTS "
            "FOR (e:Entity) ON (e.user_id)"
        )
        session.run(
            "CREATE INDEX episode_user IF NOT EXISTS "
            "FOR (ep:Episode) ON (ep.user_id)"
        )
