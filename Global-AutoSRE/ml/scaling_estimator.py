import numpy as np
from sklearn.linear_model import LinearRegression
import math
import logging

logger = logging.getLogger("ai_core.scaling_estimator")

class ScalingService:
    def __init__(self):
        # Linear Regression is perfect for short-horizon trend forecasting
        self.model = LinearRegression()
        logger.info("ScalingService initialized.")

    def predict_scaling(self, service_id: str, traffic_window: list, capacity: float, horizon_mins: float) -> dict:
        """
        Calculates the required number of replicas based on future traffic projections.
        """
        try:
            # Extract timestamps and RPS into numpy arrays
            timestamps = np.array([pt.timestamp for pt in traffic_window])
            rps = np.array([pt.requests_per_second for pt in traffic_window]).reshape(-1, 1)

            # Normalize time: convert Unix timestamps to "minutes from start" for better math stability
            t_mins = ((timestamps - timestamps[0]) / 60.0).reshape(-1, 1)

            # Fit the trendline to the recent traffic data
            self.model.fit(t_mins, rps)

            # Predict the RPS at our target future time (current time + forecast horizon)
            future_t = np.array([[t_mins[-1][0] + horizon_mins]])
            predicted_rps = self.model.predict(future_t)[0][0]

            # Floor the prediction at 0 (traffic can't be negative)
            predicted_rps = max(0.0, predicted_rps)
            current_rps = rps[-1][0]

            # Calculate replicas: Divide predicted load by single-pod capacity and round UP
            # Never suggest 0 replicas (always keep at least 1 alive)
            suggested_replicas = max(1, math.ceil(predicted_rps / capacity))

            return {
                "service_id": service_id,
                "current_rps": round(current_rps, 2),
                "predicted_rps": round(predicted_rps, 2),
                "suggested_replicas": suggested_replicas
            }

        except Exception as e:
            logger.error(f"Scaling prediction failed: {str(e)}")
            # Fail-safe: if prediction breaks, suggest 2 replicas to be safe
            return {
                "service_id": service_id,
                "current_rps": 0.0,
                "predicted_rps": 0.0,
                "suggested_replicas": 2 
            }
