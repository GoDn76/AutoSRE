import logging
from ml.memory_service import MemoryService
from ml.incident_vector_builder import IncidentVectorBuilder

logger = logging.getLogger("ai_core.incident_memory")


class IncidentMemoryService:
    """
    Backward-compatible wrapper for persistent ChromaDB-backed memory.
    Maintains original API while using ChromaDB for persistence.
    """

    def __init__(self):
        self.memory_service = MemoryService()
        self.vector_builder = IncidentVectorBuilder()
        logger.info("IncidentMemoryService initialized with ChromaDB backend")

    def store_incident(self, error_log: str, action: str) -> dict:
        """
        Stores an incident in persistent ChromaDB memory.
        Maintains backward compatibility with original API.
        """
        try:
            incident_data = {
                "service_id": "legacy",
                "decision_type": action,
                "metrics_summary": "",
                "logs_summary": error_log[:200],
                "stack_trace": None,
                "severity_score": 0.5,
                "timestamp": None,
                "execution_result": "STORED",
                "success": None,
                "resolution_time_seconds": None,
            }

            result = self.memory_service.store_incident(incident_data)
            return {
                "status": "stored",
                "total_memories": result.get("total_incidents", 0),
            }

        except Exception as e:
            logger.error(f"Failed to store incident: {str(e)}")
            raise

    def recall_incident(self, error_log: str, threshold: float = 0.50) -> dict:
        """
        Recalls similar incidents from ChromaDB memory.
        Maintains backward compatibility with original API.
        """
        try:
            # Build embedding text
            embedding_text = self.vector_builder.build_embedding_text(
                service_id="legacy",
                metrics_summary="",
                logs_summary=error_log[:200],
            )

            # Query similar incidents
            similar_incidents = self.memory_service.query_similar(embedding_text, top_k=1)

            if not similar_incidents:
                return {
                    "match_found": False,
                    "confidence": 0.0,
                    "suggested_action": None,
                }

            best_match = similar_incidents[0]
            metadata = best_match.get("metadata", {})
            distance = best_match.get("distance", 1.0)

            # Convert distance to similarity score (0-1, inverted)
            similarity_score = 1.0 - min(distance, 1.0)

            if similarity_score >= threshold:
                return {
                    "match_found": True,
                    "confidence": round(similarity_score, 2),
                    "suggested_action": metadata.get("decisionType", "UNKNOWN"),
                }

            return {
                "match_found": False,
                "confidence": round(similarity_score, 2),
                "suggested_action": None,
            }

        except Exception as e:
            logger.error(f"Failed to recall incident: {str(e)}")
            raise
