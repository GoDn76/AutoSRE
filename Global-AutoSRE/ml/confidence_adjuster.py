import logging
from typing import List, Dict, Optional

logger = logging.getLogger("ai_core.confidence_adjuster")


class ConfidenceAdjuster:
    """Adjusts confidence scores based on similar historical incidents."""

    MIN_CONFIDENCE = 0.1
    MAX_CONFIDENCE = 0.99
    TIME_PENALTY_THRESHOLD_SECS = 300  # 5 minutes

    @staticmethod
    def compute_final_confidence(
        base_confidence: float,
        similar_incidents: List[Dict],
        min_similar_for_adjustment: int = 1,
    ) -> float:
        """
        Computes final adaptive confidence using historical success data.

        Formula:
        final_confidence = (base_confidence × 0.6) + (similarity_success_weight × 0.4)

        Where similarity_success_weight considers:
        - Success rate of similar past incidents
        - Average resolution time (lower is better)

        Args:
        base_confidence: Base confidence from ML model (0.0-1.0)
        similar_incidents: List of similar past incidents with metadata
        min_similar_for_adjustment: Minimum similar incidents to apply adjustment

        Returns:
        Adjusted confidence score (0.1-0.99)
        """
        try:
            # If not enough historical data, return base confidence
            if not similar_incidents or len(similar_incidents) < min_similar_for_adjustment:
                logger.debug(
                    f"Insufficient similar incidents ({len(similar_incidents) if similar_incidents else 0}), "
                    f"returning base confidence: {base_confidence}"
                )
                return max(ConfidenceAdjuster.MIN_CONFIDENCE, min(base_confidence, ConfidenceAdjuster.MAX_CONFIDENCE))

            # Extract success metrics from similar incidents
            successful_count = 0
            total_resolution_time = 0
            valid_incidents = 0

            for incident in similar_incidents:
                metadata = incident.get("metadata", {})

                # Count successes
                if metadata.get("success", False):
                    successful_count += 1

                # Accumulate resolution times (only for completed incidents)
                resolution_time = metadata.get("resolution_time_seconds", 0)
                if resolution_time > 0:
                    total_resolution_time += resolution_time
                    valid_incidents += 1

            # Calculate success rate
            success_rate = successful_count / len(similar_incidents) if similar_incidents else 0.0

            # Calculate time penalty (lower resolution time is better)
            avg_resolution_time = (
                total_resolution_time / valid_incidents if valid_incidents > 0 else 0
            )
            time_score = 1.0 - min(
                avg_resolution_time / ConfidenceAdjuster.TIME_PENALTY_THRESHOLD_SECS, 1.0
            )

            # Calculate similarity_success_weight
            similarity_success_weight = success_rate * time_score

            # Compute final confidence
            final_confidence = (base_confidence * 0.6) + (similarity_success_weight * 0.4)

            # Clamp to valid range
            final_confidence = max(
                ConfidenceAdjuster.MIN_CONFIDENCE,
                min(final_confidence, ConfidenceAdjuster.MAX_CONFIDENCE),
            )

            logger.info(
                f"Adjusted confidence: base={base_confidence:.2f}, "
                f"success_rate={success_rate:.2f}, "
                f"avg_time={avg_resolution_time:.1f}s, "
                f"final={final_confidence:.2f}"
            )

            return final_confidence

        except Exception as e:
            logger.error(f"Failed to compute final confidence: {str(e)}")
            # Fail-safe: return slightly reduced base confidence
            return base_confidence * 0.9

    @staticmethod
    def extract_decision_influence(similar_incidents: List[Dict]) -> Dict[str, float]:
        """
        Extracts decision type influence percentages from similar incidents.

        Args:
        similar_incidents: List of similar past incidents

        Returns:
        Dict mapping decision types to percentage influence (0-1)
        """
        try:
            if not similar_incidents:
                return {}

            decision_counts = {}
            for incident in similar_incidents:
                metadata = incident.get("metadata", {})
                decision_type = metadata.get("decisionType", "UNKNOWN")

                if decision_type not in decision_counts:
                    decision_counts[decision_type] = 0
                decision_counts[decision_type] += 1

            # Convert to percentages
            total = sum(decision_counts.values())
            decision_influence = {
                decision: count / total
                for decision, count in decision_counts.items()
            }

            logger.debug(f"Decision influence: {decision_influence}")
            return decision_influence

        except Exception as e:
            logger.error(f"Failed to extract decision influence: {str(e)}")
            return {}

    @staticmethod
    def format_influence_summary(decision_influence: Dict[str, float]) -> str:
        """
        Formats decision influence into human-readable summary.

        Args:
        decision_influence: Dict of decision type to percentage

        Returns:
        Human-readable string like "SCALE 80%, RESTART 20%"
        """
        try:
            if not decision_influence:
                return "No historical data"

            items = [
                f"{decision} {round(pct * 100)}%"
                for decision, pct in sorted(
                    decision_influence.items(),
                    key=lambda x: x[1],
                    reverse=True,
                )
            ]
            return ", ".join(items)

        except Exception as e:
            logger.error(f"Failed to format influence summary: {str(e)}")
            return "Error formatting summary"
