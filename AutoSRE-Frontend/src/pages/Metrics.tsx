import { useSystemStore } from '../store/systemStore';
import LineChart from '../components/charts/LineChart';
import GlassCard from '../components/glass/GlassCard';
import { Cpu, MemoryStick, Activity, AlertTriangle, ShieldCheck, TrendingUp, CpuIcon } from 'lucide-react';

export default function Metrics() {
  const {
    cpuTrend,
    memoryTrend,
    requestRateTrend,
    errorRateTrend,
    aiConfidenceTrend,
    healingSuccessTrend,
    replicaTrend,
    avgCpu1m,
    avgCpu5m,
    avgMemory1m,
    avgMemory5m,
  } = useSystemStore();

  return (
    <div className="fade-in space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Infrastructure Telemetry</h1>
        <p className="text-sm mt-1 text-[var(--text-secondary)]">
          Real-time aggregated host metrics, service loads, and healing success indices
        </p>
      </div>

      {/* Grid of Averages */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Avg CPU (1m / 5m)</p>
            <p className="text-xl font-bold mt-1 text-[var(--text-primary)]">
              {avgCpu1m.toFixed(1)}% / {avgCpu5m.toFixed(1)}%
            </p>
          </div>
          <Cpu size={24} style={{ color: 'var(--accent-banana)' }} />
        </GlassCard>

        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Avg Memory (1m / 5m)</p>
            <p className="text-xl font-bold mt-1 text-[var(--text-primary)]">
              {avgMemory1m.toFixed(0)} / {avgMemory5m.toFixed(0)} MB
            </p>
          </div>
          <MemoryStick size={24} style={{ color: 'var(--accent-cyan)' }} />
        </GlassCard>

        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Current Request Rate</p>
            <p className="text-xl font-bold mt-1 text-[var(--text-primary)]">
              {requestRateTrend[requestRateTrend.length - 1]?.value.toFixed(1) ?? '—'} req/s
            </p>
          </div>
          <Activity size={24} style={{ color: 'var(--accent-blue)' }} />
        </GlassCard>

        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold">Incident Clear Rate</p>
            <p className="text-xl font-bold mt-1 text-[#10b981]">
              {healingSuccessTrend[healingSuccessTrend.length - 1]?.value.toFixed(1) ?? '100'}%
            </p>
          </div>
          <ShieldCheck size={24} style={{ color: '#10b981' }} />
        </GlassCard>
      </div>

      {/* Stacked Full-Width Line Charts */}
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Cpu size={16} style={{ color: 'var(--accent-banana)' }} />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Host System CPU Load Trend (%)</h2>
          </div>
          <LineChart
            data={cpuTrend}
            color="var(--accent-banana)"
            glowClass="chart-glow-banana"
            label="System CPU Load"
            unit="%"
            height={260}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MemoryStick size={16} className="text-[var(--accent-cyan)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Host System Resident Memory Trend (MB)</h2>
          </div>
          <LineChart
            data={memoryTrend}
            color="var(--accent-cyan)"
            glowClass="chart-glow-cyan"
            label="Resident Memory"
            unit=" MB"
            height={260}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-[var(--accent-blue)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Aggregate Platform Request Rate (RPS)</h2>
          </div>
          <LineChart
            data={requestRateTrend}
            color="var(--accent-blue)"
            glowClass="chart-glow-blue"
            label="Request Rate"
            unit=" req/s"
            height={260}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-[#ef4444]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Aggregate Service Error Rate (%)</h2>
          </div>
          <LineChart
            data={errorRateTrend}
            color="#ef4444"
            glowClass="chart-glow-red"
            label="Error Rate"
            unit="%"
            height={260}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck size={16} className="text-[#10b981]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">AI Decision Confidence Trend (%)</h2>
          </div>
          <LineChart
            data={aiConfidenceTrend}
            color="#10b981"
            glowClass="chart-glow-cyan"
            label="AI Confidence"
            unit="%"
            height={260}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} style={{ color: 'var(--accent-banana)' }} />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Healing Success Rate Timeline (%)</h2>
          </div>
          <LineChart
            data={healingSuccessTrend}
            color="var(--accent-banana)"
            glowClass="chart-glow-banana"
            label="Success Rate"
            unit="%"
            height={260}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <CpuIcon size={16} className="text-[var(--accent-cyan)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Service Replica Scale Trend over time</h2>
          </div>
          <LineChart
            data={replicaTrend}
            color="var(--accent-cyan)"
            glowClass="chart-glow-cyan"
            label="Active Replicas"
            unit=" instances"
            height={260}
          />
        </GlassCard>
      </div>
    </div>
  );
}
