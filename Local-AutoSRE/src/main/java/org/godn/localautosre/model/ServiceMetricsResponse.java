package org.godn.localautosre.model;

import java.util.List;

public record ServiceMetricsResponse(
    List<DataPoint> cpuData,
    List<DataPoint> memoryData,
    List<DataPoint> requestRateData
) {
    public record DataPoint(long timestamp, double value) {}
}
