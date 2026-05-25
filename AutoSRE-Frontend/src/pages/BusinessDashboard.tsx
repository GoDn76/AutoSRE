import { useState, useEffect } from 'react';
import { DollarSign, Clock, ShieldCheck, Sparkles, TrendingUp, Gauge } from 'lucide-react';
import GlassCard from '../components/glass/GlassCard';
import { getBusinessMetrics } from '../api/aiApi';
import type { BusinessMetricsResponse } from '../types/api';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function BusinessDashboard() {
  const [metrics, setMetrics] = useState<BusinessMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchMetrics = async () => {
      try {
        const data = await getBusinessMetrics();
        if (active) {
          setMetrics(data);
        }
      } catch (err) {
        console.error('Failed to fetch business metrics:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    fetchMetrics();
    // Poll every 10 seconds for real-time ROI updates
    const interval = setInterval(fetchMetrics, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="fade-in space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <DollarSign className="text-[var(--accent-banana)] animate-pulse" size={24} /> SRE Business Value & ROI Dashboard
        </h1>
        <p className="text-sm mt-1 text-[var(--text-secondary)]">
          Real-time analysis of MTTR improvements, business downtime prevented, and cumulative financial infrastructure savings.
        </p>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="skeleton-glass h-32 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[400px]">
            <div className="skeleton-glass h-full" />
            <div className="skeleton-glass h-full" />
          </div>
        </div>
      ) : metrics ? (
        <>
          {/* Grid of Averages */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <GlassCard
              className="p-5 flex items-center justify-between"
              style={{ borderLeft: '4px solid var(--accent-banana)' }}
            >
              <div>
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Total Revenue Mitigated</p>
                <p className="text-2xl font-bold mt-1 text-[var(--text-primary)]">
                  ${metrics.revenue_saved_dollars.toLocaleString()}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-lime-500/10 flex items-center justify-center text-[var(--accent-banana)]">
                <DollarSign size={20} />
              </div>
            </GlassCard>

            <GlassCard
              className="p-5 flex items-center justify-between"
              style={{ borderLeft: '4px solid var(--accent-cyan)' }}
            >
              <div>
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Prevented Downtime</p>
                <p className="text-2xl font-bold mt-1 text-[var(--text-primary)]">
                  {metrics.downtime_prevented_hours.toFixed(1)} Hours
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-[var(--accent-cyan)]">
                <Clock size={20} />
              </div>
            </GlassCard>

            <GlassCard
              className="p-5 flex items-center justify-between"
              style={{ borderLeft: '4px solid var(--accent-blue)' }}
            >
              <div>
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Mean MTTR Reduction</p>
                <p className="text-2xl font-bold mt-1 text-[var(--text-primary)]">
                  {metrics.mttr_reduction_pct.toFixed(0)}% Drop
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-[var(--accent-blue)]">
                <Gauge size={20} />
              </div>
            </GlassCard>

            <GlassCard
              className="p-5 flex items-center justify-between"
              style={{ borderLeft: '4px solid #10b981' }}
            >
              <div>
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Autonomous Success Rate</p>
                <p className="text-2xl font-bold mt-1 text-[#10b981]">
                  {(metrics.ai_healing_success_rate * 100).toFixed(1)}%
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <ShieldCheck size={20} />
              </div>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* ROI savings graph */}
            <div className="lg:col-span-8">
              <GlassCard className="p-6 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp size={16} className="text-[var(--accent-banana)]" />
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">Autonomous Self-Healing Savings Trajectory (USD)</h2>
                  </div>

                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={metrics.roi_trajectory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent-banana)" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="var(--accent-banana)" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                      <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}
                        labelStyle={{ color: 'var(--text-secondary)' }}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Area
                        name="Cumulative Financial ROI ($)"
                        type="monotone"
                        dataKey="savings"
                        stroke="var(--accent-banana)"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#savingsGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 p-4 rounded-xl border border-white/5 bg-black/40">
                  <div className="flex gap-2 items-center text-xs font-bold text-[var(--accent-cyan)] mb-1">
                    <Sparkles size={14} /> Cumulative Infrastructure Savings
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    By bypassing manual pager duties and resolving heap leaks and core congestion proactively, SRE engines saved 
                    <span className="font-bold text-[var(--accent-banana)]"> ${metrics.infrastructure_savings_dollars.toLocaleString()}</span> in operations overhead this week.
                  </p>
                </div>
              </GlassCard>
            </div>

            {/* Speeds & Manual Contrast */}
            <div className="lg:col-span-4 flex flex-col justify-between gap-6">
              <GlassCard className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[var(--accent-cyan)] mb-4 flex items-center gap-2">
                    <Gauge size={14} /> Resolution Speed Contrast
                  </h3>
                  <div className="space-y-5">
                    {/* Manual */}
                    <div>
                      <div className="flex justify-between text-[10px] text-[var(--text-secondary)] font-semibold uppercase mb-1.5">
                        <span>Manual Operations Recovery</span>
                        <span className="font-mono text-red-400 font-bold">{metrics.mean_manual_recovery_mins} Mins</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--border-color)]">
                        <div className="h-2 rounded-full bg-red-500" style={{ width: '80%' }} />
                      </div>
                    </div>

                    {/* Autonomous */}
                    <div>
                      <div className="flex justify-between text-[10px] text-[var(--text-secondary)] font-semibold uppercase mb-1.5">
                        <span>Autonomous AI Resolution</span>
                        <span className="font-mono text-[var(--accent-banana)] font-bold">{metrics.mean_recovery_speed_secs} Secs</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--border-color)]">
                        <div className="h-2 rounded-full bg-[var(--accent-banana)]" style={{ width: `${(metrics.mean_recovery_speed_secs / (metrics.mean_manual_recovery_mins * 60)) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 text-xs text-[var(--text-muted)] italic leading-relaxed text-center">
                  MTTR dropped from {metrics.mean_manual_recovery_mins} minutes down to {metrics.mean_recovery_speed_secs} seconds.
                </div>
              </GlassCard>

              <GlassCard className="p-5 flex-1 flex flex-col justify-between">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)] mb-3">
                  Autonomous SRE Summary
                </h3>
                <div className="space-y-3.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[var(--text-secondary)]">Total Auto-Remediations</span>
                    <span className="font-bold font-mono text-[var(--text-primary)]">{metrics.autonomous_resolutions} incidents</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[var(--text-secondary)]">Primary Decision Class</span>
                    <span className="font-bold font-mono text-[var(--accent-banana)] border border-lime-500/10 px-2 py-0.5 rounded bg-lime-500/5">CODE_PATCH</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[var(--text-secondary)]">Total Memory Records</span>
                    <span className="font-bold font-mono text-[var(--accent-cyan)] border border-cyan-500/10 px-2 py-0.5 rounded bg-cyan-500/5">
                      {Math.max(1, Math.round(metrics.revenue_saved_dollars / 12000))} Cases
                    </span>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-xs text-[var(--text-muted)] italic py-12">
          No metrics available. Try generating incidents to bootstrap ROI calculators.
        </div>
      )}
    </div>
  );
}
