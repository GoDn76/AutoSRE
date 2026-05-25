import logging
from typing import Optional

logger = logging.getLogger("ai_core.incident_vector_builder")


class IncidentVectorBuilder:
    """Builds consistent embedding text for incidents across all services."""

    @staticmethod
    def build_embedding_text(
        service_id: str,
        anomaly_type: Optional[str] = None,
        metrics_summary: Optional[str] = None,
        logs_summary: Optional[str] = None,
        stack_trace: Optional[str] = None,
    ) -> str:
        """
        Constructs a consistent embedding text from incident components.
        Format: service|anomaly_type|metrics|logs|stack_trace
        """
        parts = [
            service_id or "unknown_service",
            anomaly_type or "unknown_anomaly",
            metrics_summary or "no_metrics",
            logs_summary or "no_logs",
            stack_trace or "no_stack_trace",
        ]
        embedding_text = "|".join(str(p).strip()[:100] for p in parts)
        logger.debug(f"Built embedding text for {service_id} ({len(embedding_text)} chars)")
        return embedding_text

    @staticmethod
    def build_incident_document(
        service_id: str,
        anomaly_type: Optional[str],
        decision_type: str,
        metrics_summary: str,
        logs_summary: str,
        stack_trace: Optional[str],
    ) -> str:
        """
        Builds a detailed document for ChromaDB storage (for semantic search).
        """
        doc_parts = [
            f"Service: {service_id}",
            f"Anomaly Type: {anomaly_type}" if anomaly_type else "",
            f"Decision: {decision_type}",
            f"Metrics Summary: {metrics_summary}",
            f"Logs Summary: {logs_summary}",
            f"Stack Trace: {stack_trace}" if stack_trace else "",
        ]
        document = "\n".join(part for part in doc_parts if part)
        return document
