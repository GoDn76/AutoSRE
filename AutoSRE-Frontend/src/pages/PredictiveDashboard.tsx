import { useState, useEffect } from 'react';
import { Brain, TrendingUp, Cpu, MemoryStick, ShieldAlert, Sparkles, Server } from 'lucide-react';
import GlassCard from '../components/glass/GlassCard';
import { getPredictiveMemory, getPredictiveCpu, getPredictiveScaling, getAnomalyStatus } from '../api/aiApi';
import type {
  PredictiveMemoryResponse,
  PredictiveCpuResponse,
  PredictiveScalingResponse,
  AnomalyStatusResponse
} from '../types/api';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function PredictiveDashboard() {
  const [serviceId, setServiceId] = useState('victim-memory-leak');
  const [loading, setLoading] = useState(true);
  
  // States for predictive data
  const [memoryPred, setMemoryPred] = useState<PredictiveMemoryResponse | null>(null);
  const [cpuPred, setCpuPred] = useState<PredictiveCpuResponse | null>(null);
  const [scalingPred, setScalingPred] = useState<PredictiveScalingResponse | null>(null);
  const [anomalyStatus, setAnomalyStatus] = useState<AnomalyStatusResponse | null>(null);

  // Fetch predictive analytics
  const fetchAnalytics = async (id: string, isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    }
    try {
      const [mem, cpu, scale, anomaly] = await Promise.all([
        getPredictiveMemory(id),
        getPredictiveCpu(id),
        getPredictiveScaling(id),
        getAnomalyStatus(id)
      ]);
      setMemoryPred(mem);
      setCpuPred(cpu);
      setScalingPred(scale);
      setAnomalyStatus(anomaly);
    } catch (err) {
      console.error('Failed to load predictive analytics:', err);
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchAnalytics(serviceId, true);
    // Poll every 5 seconds for simulated/real-time forecasting
    const interval = setInterval(() => fetchAnalytics(serviceId, false), 5000);
    return () => clearInterval(interval);
  }, [serviceId]);

  // Generate synthetic chart data based on loaded backend values
  const getMemoryLeakTrend = () => {
    if (!memoryPred) return [];
    const points = [];
    const baseVal = 42; // starting RAM percentage
    const hasLeak = memoryPred.leak_detected;
    
    for (let i = 0; i <= 10; i++) {
      const timeOffset = i * 2; // every 2 minutes
      let ramUsage = baseVal;
      if (hasLeak) {
        // Ramp exponentially towards 100%
        ramUsage = Math.min(baseVal + Math.pow(i, 1.7) * 1.5, 98);
      } else {
        // Normal system jitter
        ramUsage = baseVal + Math.sin(i) * 1.5;
      }
      points.push({
        time: `T+${timeOffset}m`,
        RAM: Math.round(ramUsage),
        Limit: 90
      });
    }
    return points;
  };

  const getCpuSpikeTrend = () => {
    if (!cpuPred) return [];
    const points = [];
    const hasSpike = cpuPred.spike_detected;

    for (let i = 0; i <= 10; i++) {
      let cpuLoad = 25 + Math.sin(i) * 6;
      if (hasSpike) {
        if (i >= 5) {
          // Sharp GIL thread-lock spike starting midway
          cpuLoad = Math.min(94 + Math.random() * 5, 99.8);
        } else {
          cpuLoad = 35 + i * 8;
        }
      }
      points.push({
        time: `${i * 2}s`,
        CPU: Math.round(cpuLoad),
        AnomalyThreshold: 85
      });
    }
    return points;
  };

  const getScalingProjections = () => {
    if (!scalingPred) return [];
    const points = [];
    const currentRps = scalingPred.traffic_forecast_rps;
    const currentRepl = scalingPred.current_replicas;
    const recommendedRepl = scalingPred.recommended_replicas;

    for (let i = 0; i <= 8; i++) {
      const forecastMultiplier = 1 + Math.sin(i / 1.5) * 0.4;
      const traffic = Math.round(currentRps * forecastMultiplier);
      const replicas = traffic > currentRps * 1.2 ? recommendedRepl : currentRepl;
      
      points.push({
        time: `H+${i * 5}m`,
        TrafficLoad: traffic,
        ReplicaCount: replicas * 30 // scale up count to fit on same dual y-axis visually
      });
    }
    return points;
  };

  return (
    <div className="fade-in space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Brain className="text-[var(--accent-cyan)] animate-pulse" size={24} /> Predictive Intelligence & Forecasting
          </h1>
          <p className="text-sm mt-1 text-[var(--text-secondary)]">
            Machine Learning anomaly detection, memory leak slope estimations (TTF), and auto-scaling traffic forecasts.
          </p>
        </div>
        
        {/* Service selector */}
        <div className="flex gap-2">
          {['victim-memory-leak', 'victim-python', 'victim-node'].map((id) => (
            <button
              key={id}
              onClick={() => setServiceId(id)}
              className={`text-xs font-mono font-semibold px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
                serviceId === id
                  ? 'border-[var(--accent-cyan)] bg-[rgba(6,182,212,0.1)] text-[var(--accent-cyan)] font-bold'
                  : 'border-white/5 bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'
              }`}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="skeleton-glass h-32 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[400px]">
            <div className="skeleton-glass h-full" />
            <div className="skeleton-glass h-full" />
          </div>
        </div>
      ) : (
        <>
          {/* Top Level Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Memory Leak Alert Status */}
            <GlassCard
              className="p-5 flex flex-col justify-between"
              style={{
                borderLeft: `4px solid ${memoryPred?.leak_detected ? '#ef4444' : 'var(--accent-banana)'}`,
                boxShadow: memoryPred?.leak_detected ? '0 0 15px rgba(239, 68, 68, 0.1)' : 'none'
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Memory Leak Status</h3>
                  <p className="text-lg font-bold mt-1.5 text-[var(--text-primary)]">
                    {memoryPred?.leak_detected ? 'OOM Leak Threat' : 'Heap Stable'}
                  </p>
                </div>
                <MemoryStick size={24} className={memoryPred?.leak_detected ? 'text-red-400 animate-bounce' : 'text-lime-400'} />
              </div>
              <div className="mt-4">
                <span className="text-xs font-mono font-semibold text-[var(--text-secondary)]">Time-to-Failure:</span>{' '}
                <span className={`text-xs font-bold font-mono ${memoryPred?.leak_detected ? 'text-red-400' : 'text-green-400'}`}>
                  {memoryPred?.time_to_failure_mins ? `${memoryPred.time_to_failure_mins} Mins` : 'Stable (∞)'}
                </span>
              </div>
            </GlassCard>

            {/* Isolation Forest CPU Anomaly */}
            <GlassCard
              className="p-5 flex flex-col justify-between"
              style={{
                borderLeft: `4px solid ${cpuPred?.spike_detected ? '#f97316' : 'var(--accent-cyan)'}`,
                boxShadow: cpuPred?.spike_detected ? '0 0 15px rgba(249, 115, 22, 0.1)' : 'none'
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">CPU Isolation Anomaly</h3>
                  <p className="text-lg font-bold mt-1.5 text-[var(--text-primary)]">
                    {cpuPred?.spike_detected ? 'Thread-Pool Lock' : 'Load Regular'}
                  </p>
                </div>
                <Cpu size={24} className={cpuPred?.spike_detected ? 'text-orange-400 animate-spin' : 'text-cyan-400'} />
              </div>
              <div className="mt-4">
                <span className="text-xs font-mono font-semibold text-[var(--text-secondary)]">Confidence Score:</span>{' '}
                <span className="text-xs font-bold font-mono text-[var(--accent-cyan)]">
                  {((cpuPred?.confidence_score ?? 0.95) * 100).toFixed(0)}%
                </span>
              </div>
            </GlassCard>

            {/* Elastic Scale Forecast */}
            <GlassCard
              className="p-5 flex flex-col justify-between"
              style={{ borderLeft: '4px solid var(--accent-blue)' }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Capacity Projection</h3>
                  <p className="text-lg font-bold mt-1.5 text-[var(--text-primary)]">
                    Replicas: {scalingPred?.current_replicas} ➔ {scalingPred?.recommended_replicas}
                  </p>
                </div>
                <Server size={24} className="text-cyan-400" />
              </div>
              <div className="mt-4">
                <span className="text-xs font-mono font-semibold text-[var(--text-secondary)]">Forecasted Traffic:</span>{' '}
                <span className="text-xs font-bold font-mono text-cyan-300">
                  {scalingPred?.traffic_forecast_rps.toFixed(1)} RPS
                </span>
              </div>
            </GlassCard>
          </div>

          {/* Anomaly banner if detected */}
          {anomalyStatus?.anomaly_detected && (
            <GlassCard className="p-4 border border-red-500/20 bg-red-950/5 flex gap-4 items-center fade-in">
              <ShieldAlert size={28} className="text-red-500 shrink-0 animate-bounce" />
              <div className="flex-1">
                <h3 className="text-xs font-bold text-red-400 uppercase tracking-wide">
                  CRITICAL PREDICTIVE THREAT: {anomalyStatus.anomaly_type} (Severity: {(anomalyStatus.severity_score * 10).toFixed(1)}/10)
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {anomalyStatus.details}
                </p>
              </div>
              <span className="text-xs font-mono bg-red-500 text-black font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg">
                HEALING ENGAGED
              </span>
            </GlassCard>
          )}

          {/* Core Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Memory Leak Trend Line */}
            <GlassCard className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MemoryStick size={16} className="text-[var(--accent-banana)]" />
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">Heap Leak Forecasting Slope (Linear Regression)</h2>
                </div>
                {memoryPred?.leak_detected && (
                  <span className="text-[9px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
                    OOM Danger
                  </span>
                )}
              </div>

              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={getMemoryLeakTrend()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={memoryPred?.leak_detected ? '#ef4444' : 'var(--accent-banana)'} stopOpacity={0.25}/>
                      <stop offset="95%" stopColor={memoryPred?.leak_detected ? '#ef4444' : 'var(--accent-banana)'} stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                    labelStyle={{ color: 'var(--text-secondary)' }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <Area
                    name="Simulated Heap Allocation (%)"
                    type="monotone"
                    dataKey="RAM"
                    stroke={memoryPred?.leak_detected ? '#ef4444' : 'var(--accent-banana)'}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#ramGrad)"
                  />
                  <Area
                    name="SRE Alert Ceiling (%)"
                    type="monotone"
                    dataKey="Limit"
                    stroke="#b4ff32"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>

              <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/5">
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">AI Recommendation:</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1 font-medium">{memoryPred?.recommended_action} - {memoryPred?.details}</p>
              </div>
            </GlassCard>

            {/* CPU Isolation Forest Projection */}
            <GlassCard className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Cpu size={16} className="text-[var(--accent-cyan)]" />
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">Isolation Forest CPU Spike Analysis</h2>
                </div>
                {cpuPred?.spike_detected && (
                  <span className="text-[9px] font-mono font-bold bg-orange-500/10 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
                    Anomaly Triggered
                  </span>
                )}
              </div>

              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={getCpuSpikeTrend()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={cpuPred?.spike_detected ? '#f97316' : 'var(--accent-cyan)'} stopOpacity={0.25}/>
                      <stop offset="95%" stopColor={cpuPred?.spike_detected ? '#f97316' : 'var(--accent-cyan)'} stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                    labelStyle={{ color: 'var(--text-secondary)' }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <Area
                    name="Calculated CPU Load (%)"
                    type="monotone"
                    dataKey="CPU"
                    stroke={cpuPred?.spike_detected ? '#f97316' : 'var(--accent-cyan)'}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#cpuGrad)"
                  />
                  <Area
                    name="Anomaly Threshold (%)"
                    type="monotone"
                    dataKey="AnomalyThreshold"
                    stroke="#ef4444"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>

              <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/5">
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">AI Recommendation:</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1 font-medium">{cpuPred?.recommended_action} - {cpuPred?.details}</p>
              </div>
            </GlassCard>
          </div>

          {/* Traffic Forecasting Scale Chart */}
          <GlassCard className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={16} className="text-cyan-400" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Auto-Scaling Capacity Forecasts (Dual Y-Axis Modeling)</h2>
            </div>

            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={getScalingProjections()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="trafficGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent-cyan)" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="var(--accent-cyan)" stopOpacity={0.05}/>
                  </linearGradient>
                  <linearGradient id="replGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <YAxis yAxisId="left" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} domain={[0, 150]} />
                <Tooltip
                  contentStyle={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                  labelStyle={{ color: 'var(--text-secondary)' }}
                />
                <Legend verticalAlign="top" height={36} />
                <Area
                  yAxisId="left"
                  name="Forecasted Traffic (RPS)"
                  type="monotone"
                  dataKey="TrafficLoad"
                  stroke="var(--accent-cyan)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#trafficGrad)"
                />
                <Area
                  yAxisId="right"
                  name="Scale Replica Cap (x30)"
                  type="stepAfter"
                  dataKey="ReplicaCount"
                  stroke="#10b981"
                  strokeWidth={1.5}
                  fillOpacity={1}
                  fill="url(#replGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>

            <div className="mt-4 p-4 rounded-xl border border-white/5 bg-black/40">
              <div className="flex gap-2 items-center text-xs font-bold text-[var(--accent-banana)] mb-1">
                <Sparkles size={14} /> AI Scaling Rationale
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {scalingPred?.reasoning} Confidence scale score sits at {((scalingPred?.confidence_score ?? 0.9) * 100).toFixed(0)}%.
              </p>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
}
