import logging
import json
from datetime import datetime
from typing import List, Dict, Optional
from ml.config import ChromaDBConfig
from ml.incident_vector_builder import IncidentVectorBuilder

logger = logging.getLogger("ai_core.memory_service")


class MemoryService:
    """Persistent episodic memory service using ChromaDB backend."""

    def __init__(self):
        self.collection = ChromaDBConfig.get_collection()
        self.vector_builder = IncidentVectorBuilder()
        logger.info("MemoryService initialized with ChromaDB backend")

    def store_incident(self, incident_data: Dict) -> Dict:
        """
        Stores a new incident in ChromaDB with full metadata.

        Args:
            incident_data: Dict with keys:
                - incident_id: str
                - service_id: str
                - anomaly_type: Optional[str]
                - decision_type: str
                - confidence: float
                - metrics_summary: str
                - logs_summary: str
                - stack_trace: Optional[str]
                - severity_score: float
                - execution_result: Optional[str] (HEALED, FAILED, PENDING)
                - resolution_time_seconds: Optional[float]
                - success: Optional[bool]

        Returns:
            {"status": "stored", "incident_id": "...", "total_incidents": N}
        """
        try:
            incident_id = incident_data.get("incident_id", f"incident-{datetime.utcnow().timestamp()}")
            service_id = incident_data.get("service_id", "unknown")

            # Build embedding text for semantic search
            embedding_text = self.vector_builder.build_embedding_text(
                service_id=service_id,
                anomaly_type=incident_data.get("anomaly_type"),
                metrics_summary=incident_data.get("metrics_summary", ""),
                logs_summary=incident_data.get("logs_summary", ""),
                stack_trace=incident_data.get("stack_trace"),
            )

            # Prepare metadata (all fields that can be filtered/analyzed later)
            metadata = {
                "service": service_id,
                "decisionType": incident_data.get("decision_type", "UNKNOWN"),
                "anomalyType": incident_data.get("anomaly_type", "UNKNOWN"),
                "confidence": float(incident_data.get("confidence", 0.0)),
                "severity": float(incident_data.get("severity_score", 0.5)),
                "timestamp": incident_data.get("timestamp", datetime.utcnow().isoformat()),
                "execution_result": incident_data.get("execution_result", "PENDING"),
                "success": bool(incident_data.get("success", False)),
                "resolution_time_seconds": float(incident_data.get("resolution_time_seconds", 0)),
            }

            # Store in ChromaDB
            self.collection.add(
                ids=[incident_id],
                documents=[embedding_text],
                metadatas=[metadata],
            )

            logger.info(f"Stored incident {incident_id} in ChromaDB")
            return {
                "status": "stored",
                "incident_id": incident_id,
                "total_incidents": self.collection.count(),
            }

        except Exception as e:
            logger.error(f"Failed to store incident: {str(e)}")
            raise

    def query_similar(self, embedding_text: str, top_k: int = 5) -> List[Dict]:
        """
        Queries for similar past incidents using semantic search.

        Args:
            embedding_text: Text representation of current incident
            top_k: Number of similar incidents to return

        Returns:
            List of similar incident metadata dicts
        """
        try:
            if self.collection.count() == 0:
                logger.info("No incidents in memory yet")
                return []

            results = self.collection.query(
                query_texts=[embedding_text],
                n_results=min(top_k, self.collection.count()),
            )

            similar_incidents = []
            if results["metadatas"] and len(results["metadatas"]) > 0:
                for i, metadata in enumerate(results["metadatas"][0]):
                    incident = {
                        "id": results["ids"][0][i] if results["ids"] and len(results["ids"]) > 0 else None,
                        "metadata": metadata,
                        "distance": results["distances"][0][i] if results["distances"] and len(results["distances"]) > 0 else 0,
                    }
                    similar_incidents.append(incident)

            logger.info(f"Found {len(similar_incidents)} similar incidents")
            return similar_incidents

        except Exception as e:
            logger.error(f"Failed to query similar incidents: {str(e)}")
            return []

    def update_feedback(self, incident_id: str, success: bool, resolution_time_seconds: float) -> Dict:
        """
        Updates incident metadata with post-execution feedback.

        Args:
            incident_id: ID of incident to update
            success: Whether healing succeeded
            resolution_time_seconds: Time taken to heal

        Returns:
            {"status": "updated", "incident_id": "..."}
        """
        try:
            # Retrieve existing incident
            existing = self.collection.get(ids=[incident_id])

            if not existing or not existing["metadatas"] or len(existing["metadatas"]) == 0:
                logger.warning(f"Incident {incident_id} not found in memory")
                return {"status": "not_found", "incident_id": incident_id}

            # Update metadata
            old_metadata = existing["metadatas"][0]
            updated_metadata = {
                **old_metadata,
                "success": bool(success),
                "resolution_time_seconds": float(resolution_time_seconds),
                "execution_result": "HEALED" if success else "FAILED",
            }

            # Update in ChromaDB
            self.collection.update(
                ids=[incident_id],
                metadatas=[updated_metadata],
            )

            logger.info(
                f"Updated incident {incident_id}: success={success}, resolution_time={resolution_time_seconds}s"
            )
            return {"status": "updated", "incident_id": incident_id}

        except Exception as e:
            logger.error(f"Failed to update feedback for {incident_id}: {str(e)}")
            raise

    def get_decision_statistics(self, service_id: Optional[str] = None) -> Dict:
        """
        Retrieves statistics about decisions and their success rates.

        Args:
            service_id: Optional service filter

        Returns:
            Dict with decision type statistics
        """
        try:
            all_incidents = self.collection.get()

            if not all_incidents or not all_incidents["metadatas"]:
                return {
                    "total_incidents": 0,
                    "decision_stats": {},
                }

            decision_stats = {}
            for metadata in all_incidents["metadatas"]:
                if service_id and metadata.get("service") != service_id:
                    continue

                decision_type = metadata.get("decisionType", "UNKNOWN")
                if decision_type not in decision_stats:
                    decision_stats[decision_type] = {
                        "total": 0,
                        "successful": 0,
                        "failed": 0,
                        "avg_resolution_time": 0,
                        "total_resolution_time": 0,
                    }

                stats = decision_stats[decision_type]
                stats["total"] += 1

                if metadata.get("success"):
                    stats["successful"] += 1
                else:
                    stats["failed"] += 1

                resolution_time = metadata.get("resolution_time_seconds", 0)
                stats["total_resolution_time"] += resolution_time

            # Calculate averages
            for decision_type in decision_stats:
                stats = decision_stats[decision_type]
                if stats["total"] > 0:
                    stats["avg_resolution_time"] = round(
                        stats["total_resolution_time"] / stats["total"], 2
                    )
                    stats["success_rate"] = round(stats["successful"] / stats["total"], 2)

            return {
                "total_incidents": len(all_incidents["metadatas"]),
                "decision_stats": decision_stats,
            }

        except Exception as e:
            logger.error(f"Failed to get decision statistics: {str(e)}")
            return {"total_incidents": 0, "decision_stats": {}}
