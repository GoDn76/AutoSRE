import numpy as np
import collections
from scipy.stats import linregress
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import IsolationForest
import logging
import uuid

logger = logging.getLogger("ai_core.anomaly_detector")

class AnomalyDetector:
    """Legacy/Original Regression and Z-score based anomaly detector."""
    def __init__(self, history_size=50):
        # Store recent memory and CPU points per service
        self.memory_history = collections.defaultdict(lambda: collections.deque(maxlen=history_size))
        self.cpu_history = collections.defaultdict(lambda: collections.deque(maxlen=history_size))
        self.history_size = history_size

    def add_memory_data(self, service_id: str, mem_mb: float):
        self.memory_history[service_id].append(mem_mb)

    def add_cpu_data(self, service_id: str, cpu_pct: float):
        self.cpu_history[service_id].append(cpu_pct)

    def detect_memory_leak(self, service_id: str) -> bool:
        """
        Uses Linear Regression over the memory history.
        If the slope is consistently positive and above a threshold, flag a leak.
        """
        history = list(self.memory_history[service_id])
        if len(history) < 10:
            return False # Not enough data
            
        X = np.arange(len(history)).reshape(-1, 1)
        y = np.array(history).reshape(-1, 1)
        
        model = LinearRegression()
        model.fit(X, y)
        slope = model.coef_[0][0]
        
        # If memory is growing by > 1MB per tick consistently
        if slope > 1.0: 
            return True
        return False

    def detect_cpu_spike(self, service_id: str) -> bool:
        """
        Uses Z-Score to detect sudden CPU spikes.
        """
        history = list(self.cpu_history[service_id])
        if len(history) < 10:
            return False
            
        recent_val = history[-1]
        past_vals = history[:-1]
        
        mean = np.mean(past_vals)
        std = np.std(past_vals)
        
        if std == 0:
            return False
            
        z_score = (recent_val - mean) / std
        
        # If CPU is 3 standard deviations above the mean, flag spike
        if z_score > 3.0 and recent_val > 80.0:
            return True
        return False


class AnomalyDetectorService:
    """Modern Isolation Forest & Linear regression multi-dimensional anomaly detection service."""
    def __init__(self):
        # Isolation Forest is lightweight and great for multi-dimensional anomaly detection
        self.spike_model = IsolationForest(n_estimators=100, contamination=0.1, random_state=42)
        logger.info("AnomalyDetectorService initialized.")

    def analyze_window(self, service_id: str, metrics: list) -> dict:
        """
        Analyzes a time-series window of metrics for memory leaks and sudden spikes.
        """
        incident_id = f"anomaly-{uuid.uuid4().hex[:8]}"

        try:
            # Extract arrays
            timestamps = np.array([m.timestamp for m in metrics])
            memory = np.array([m.memory_usage for m in metrics])

            # Feature matrix for Isolation Forest: [CPU, Memory, Latency, Errors]
            feature_matrix = np.array([
                [m.cpu_usage, m.memory_usage, m.latency_ms, m.error_rate]
                for m in metrics
            ])

            # 1. Check for Slow-Burn Memory Leaks (Predictive)
            leak_detected, ttf, leak_confidence = self._detect_memory_leak(timestamps, memory)
            if leak_detected:
                metrics_summary = f"Memory leak: {memory[-1]:.1f}% usage, TTF {ttf:.1f} mins"
                return {
                    "service_id": service_id,
                    "is_anomaly": True,
                    "anomaly_type": "MEMORY_LEAK",
                    "confidence_score": leak_confidence,
                    "time_to_failure_mins": ttf,
                    "recommended_action": "RESTART_POD",
                    "details": f"Predictive crash in {ttf:.1f} mins due to memory exhaustion.",
                    "incident_id": incident_id,
                    "metrics_summary": metrics_summary,
                }

            # 2. Check for Sudden Spikes (CPU/Latency/Errors)
            spike_detected, spike_confidence, detail_msg = self._detect_metric_spike(feature_matrix)
            if spike_detected:
                metrics_summary = f"Resource spike: CPU={feature_matrix[-1][0]:.1f}%, Memory={feature_matrix[-1][1]:.1f}%, Latency={feature_matrix[-1][2]:.1f}ms"
                return {
                    "service_id": service_id,
                    "is_anomaly": True,
                    "anomaly_type": "RESOURCE_SPIKE",
                    "confidence_score": spike_confidence,
                    "time_to_failure_mins": None,
                    "recommended_action": "SCALE_REPLICAS",
                    "details": detail_msg,
                    "incident_id": incident_id,
                    "metrics_summary": metrics_summary,
                }

            # No anomalies detected
            return {
                "service_id": service_id,
                "is_anomaly": False,
                "confidence_score": 1.0,
                "details": "System operating normally.",
                "incident_id": incident_id,
                "metrics_summary": "Normal operation",
            }

        except Exception as e:
            logger.error(f"Error during anomaly detection: {str(e)}")
            raise

    def _detect_memory_leak(self, timestamps: np.ndarray, memory: np.ndarray):
        """
        Uses Linear Regression to calculate the slope of memory usage.
        Returns: (is_leak, time_to_failure_mins, confidence)
        """
        # Normalize timestamps to minutes starting from 0 for numerical stability
        t_mins = (timestamps - timestamps[0]) / 60.0 
        
        slope, intercept, r_value, p_value, std_err = linregress(t_mins, memory)
        
        # Heuristics for a dangerous memory leak:
        # 1. Slope is positive and steep enough (e.g., > 1% per minute)
        # 2. R-squared is high (the growth is highly linear/consistent, not fluctuating)
        r_squared = r_value ** 2

        if slope > 0.5 and r_squared > 0.8:
            # Predict Time to Failure (TTF) - when memory hits 95%
            current_mem = memory[-1]
            remaining_mem = 95.0 - current_mem
            ttf_mins = remaining_mem / slope if slope > 0 else 0
            
            # If crash is predicted within the next 15 minutes, flag it
            if 0 < ttf_mins < 15:
                confidence = min(r_squared + 0.1, 0.99) # Cap at 99%
                return True, round(ttf_mins, 1), round(confidence, 2)
                
        return False, None, 0.0

    def _detect_metric_spike(self, feature_matrix: np.ndarray):
        """
        Uses Isolation Forest to detect if the most recent data points are extreme anomalies.
        """
        # Fit on the current window. 
        self.spike_model.fit(feature_matrix)
        
        # Predict anomaly for the most recent data point (-1 = anomaly, 1 = normal)
        latest_point = feature_matrix[-1].reshape(1, -1)
        prediction = self.spike_model.predict(latest_point)[0]
        
        if prediction == -1:
            # Calculate anomaly score (lower is more anomalous)
            decision_score = self.spike_model.decision_function(latest_point)[0]
            # Normalize score roughly to a 0-1 confidence percentage
            confidence = round(min(abs(decision_score) * 2, 0.95), 2)
            
            return True, confidence, "Sudden spike detected in multi-dimensional metrics."
            
        return False, 0.0, ""
