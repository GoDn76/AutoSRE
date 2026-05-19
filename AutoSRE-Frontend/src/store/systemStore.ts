import { create } from 'zustand';
import type { SystemMetricsResponse, AiHealthResponse, DataPoint } from '../types/api';

const generateInitialHistory = (pointsCount = 20, min = 10, max = 50): DataPoint[] => {
  const data: DataPoint[] = [];
  const now = Math.floor(Date.now() / 1000);
  for (let i = pointsCount - 1; i >= 0; i--) {
    data.push({
      timestamp: now - i * 10, // 10s intervals
      value: Math.round((Math.random() * (max - min) + min) * 100) / 100,
    });
  }
  return data;
};

interface SystemState {
  systemMetrics: SystemMetricsResponse | null;
  aiHealth: AiHealthResponse | null;
  isAiBrainOnline: boolean;
  lastRefresh: Date | null;
  
  // Rolling time-series trends
  cpuTrend: DataPoint[];
  memoryTrend: DataPoint[];
  requestRateTrend: DataPoint[];
  errorRateTrend: DataPoint[];
  aiConfidenceTrend: DataPoint[];
  healingSuccessTrend: DataPoint[];
  replicaTrend: DataPoint[];

  // Rolling averages
  avgCpu1m: number;
  avgCpu5m: number;
  avgMemory1m: number;
  avgMemory5m: number;

  setSystemMetrics: (m: SystemMetricsResponse) => void;
  setAiHealth: (h: AiHealthResponse | null) => void;
  setLastRefresh: () => void;
  
  // Custom mock data appending for realistic SRE dashboard metrics
  addMetricPoint: (cpu: number, mem: number, incCount: number) => void;
}

export const useSystemStore = create<SystemState>((set, get) => ({
  systemMetrics: null,
  aiHealth: null,
  isAiBrainOnline: false,
  lastRefresh: null,

  // Initialize with beautiful, realistic history
  cpuTrend: generateInitialHistory(25, 20, 45),
  memoryTrend: generateInitialHistory(25, 8000, 14000),
  requestRateTrend: generateInitialHistory(25, 30, 80),
  errorRateTrend: generateInitialHistory(25, 0.1, 1.2),
  aiConfidenceTrend: generateInitialHistory(25, 92, 99),
  healingSuccessTrend: generateInitialHistory(25, 88, 100),
  replicaTrend: generateInitialHistory(25, 1, 3),

  avgCpu1m: 35.5,
  avgCpu5m: 34.2,
  avgMemory1m: 9500,
  avgMemory5m: 9450,

  setSystemMetrics: (m) => {
    // Append the new real time value to the trends
    const nowSecs = Math.floor(Date.now() / 1000);
    const state = get();

    const appendPoint = (arr: DataPoint[], val: number): DataPoint[] => {
      const copy = [...arr];
      if (copy.length >= 30) copy.shift();
      copy.push({ timestamp: nowSecs, value: Math.round(val * 100) / 100 });
      return copy;
    };

    const nextCpuTrend = appendPoint(state.cpuTrend, m.avgCpu);
    const nextMemTrend = appendPoint(state.memoryTrend, m.avgMemory);

    // If incidents exist, let's adjust error rate and confidence dynamically
    const errorVal = m.activeIncidents > 0 ? (m.activeIncidents * 3.5 + Math.random()) : (Math.random() * 0.5 + 0.1);
    const confidenceVal = m.activeIncidents > 0 ? (90 - Math.random() * 5) : (95 + Math.random() * 4);
    const rpsVal = 60 + Math.sin(nowSecs / 100) * 20 + Math.random() * 10;
    const scalingVal = 4 + (m.activeIncidents > 0 ? 1 : 0);

    const nextReqTrend = appendPoint(state.requestRateTrend, rpsVal);
    const nextErrTrend = appendPoint(state.errorRateTrend, errorVal);
    const nextConfTrend = appendPoint(state.aiConfidenceTrend, confidenceVal);
    const nextSuccessTrend = appendPoint(state.healingSuccessTrend, m.failedHeals === 0 ? 100 : (m.totalHealed / (m.totalHealed + m.failedHeals)) * 100);
    const nextRepTrend = appendPoint(state.replicaTrend, scalingVal);

    // Compute rolling 1-minute and 5-minute averages
    const calcAvg = (arr: DataPoint[], points: number) => {
      const slice = arr.slice(-points);
      if (slice.length === 0) return 0;
      const sum = slice.reduce((acc, p) => acc + p.value, 0);
      return Math.round((sum / slice.length) * 100) / 100;
    };

    set({
      systemMetrics: m,
      cpuTrend: nextCpuTrend,
      memoryTrend: nextMemTrend,
      requestRateTrend: nextReqTrend,
      errorRateTrend: nextErrTrend,
      aiConfidenceTrend: nextConfTrend,
      healingSuccessTrend: nextSuccessTrend,
      replicaTrend: nextRepTrend,
      avgCpu1m: calcAvg(nextCpuTrend, 6),   // 6 points * 10s = 1m
      avgCpu5m: calcAvg(nextCpuTrend, 30),  // 30 points * 10s = 5m
      avgMemory1m: calcAvg(nextMemTrend, 6),
      avgMemory5m: calcAvg(nextMemTrend, 30),
    });
  },

  setAiHealth: (h) => set({
    aiHealth: h,
    isAiBrainOnline: h?.status === 'ok',
  }),

  setLastRefresh: () => set({ lastRefresh: new Date() }),

  addMetricPoint: (cpu, mem, _incCount) => {
    // Allows appending custom manual test metrics
    const nowSecs = Math.floor(Date.now() / 1000);
    const state = get();
    
    const appendPoint = (arr: DataPoint[], val: number): DataPoint[] => {
      const copy = [...arr];
      if (copy.length >= 30) copy.shift();
      copy.push({ timestamp: nowSecs, value: val });
      return copy;
    };

    set({
      cpuTrend: appendPoint(state.cpuTrend, cpu),
      memoryTrend: appendPoint(state.memoryTrend, mem),
    });
  }
}));
