import numpy as np
from sklearn.linear_model import LinearRegression
import collections

class AnomalyDetector:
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
