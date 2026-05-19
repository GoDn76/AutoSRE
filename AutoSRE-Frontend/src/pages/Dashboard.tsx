import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Server, AlertTriangle, Cpu, MemoryStick, Brain,
  Activity, ShieldAlert, ChevronRight, CheckCircle2
} from 'lucide-react';
import { getIncidents } from '../api/controlApi';
import { useSystemStore } from '../store/systemStore';
import GlassCard from '../components/glass/GlassCard';
import LineChart from '../components/charts/LineChart';
import type { IncidentResponse } from '../types/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    systemMetrics,
    isAiBrainOnline,
    cpuTrend,
    memoryTrend,
    requestRateTrend,
    errorRateTrend,
  } = useSystemStore();

  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loadingIncidents, setLoadingIncidents] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(data || []))
      .catch((err) => console.error('Failed to fetch incidents:', err))
      .finally(() => setLoadingIncidents(false));
  }, []);

  return (
    <div className="fade-in space-y-8">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">SRE Mission Control</h1>
        <p className="text-sm mt-1 text-[var(--text-secondary)]">
          Real-time system health telemetry and autonomous AI-powered healing insights
        </p>
      </div>

      {/* Hero Centerpiece Section (OpsMind recreation) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        {/* Left: Production Cluster Status Panel */}
        <GlassCard className="p-6 h-[380px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Management Cluster</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-green-500/10 text-green-500 border border-green-500/20">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-6">AWS - us-east-1 (Auto-Scale)</p>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">Dynamic Discovery Nodes</span>
                  <span className="font-semibold text-green-500">4 / 4 Registered</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--border-color)]">
                  <div className="h-1.5 rounded-full bg-green-500" style={{ width: '100%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">System CPU Load</span>
                  <span className="font-semibold text-[var(--accent-purple)]">
                    {systemMetrics ? systemMetrics.avgCpu.toFixed(1) : '0'}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--border-color)]">
                  <div
                    className="h-1.5 rounded-full bg-[var(--accent-purple)]"
                    style={{ width: `${systemMetrics ? Math.min(systemMetrics.avgCpu, 100) : 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">Resident RAM Capacity</span>
                  <span className="font-semibold text-[var(--accent-cyan)]">
                    {systemMetrics ? systemMetrics.avgMemory.toFixed(0) : '0'} MB
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--border-color)]">
                  <div
                    className="h-1.5 rounded-full bg-[var(--accent-cyan)]"
                    style={{ width: `${systemMetrics ? Math.min((systemMetrics.avgMemory / 16000) * 100, 100) : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-color)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Target Discovery Type</span>
            <span className="font-mono text-[var(--accent-cyan)]">HTTP SD Discovery</span>
          </div>
        </GlassCard>

        {/* Centerpiece Globe Hero (OpsMind style) */}
        <div className="flex flex-col items-center justify-center h-[380px] relative">
          <div className="globe-ring-1" style={isAiBrainOnline ? {} : { borderColor: 'rgba(239, 68, 68, 0.3)' }} />
          <div className="globe-ring-2" style={isAiBrainOnline ? {} : { borderColor: 'rgba(239, 68, 68, 0.25)' }} />
          <div
            className="centerpiece-globe flex items-center justify-center"
            style={isAiBrainOnline ? {} : {
              background: 'radial-gradient(circle at 30% 30%, #ef4444 0%, #b91c1c 50%, #450a0a 100%)',
              boxShadow: '0 0 80px rgba(239, 68, 68, 0.55), inset -20px -20px 50px rgba(0, 0, 0, 0.9), inset 20px 20px 50px rgba(255, 255, 255, 0.3)'
            }}
          >
            <div className={`absolute inset-0 rounded-full blur-xl animate-pulse ${isAiBrainOnline ? 'bg-purple-500/20' : 'bg-red-500/20'}`} />
            <Brain
              size={56}
              className={isAiBrainOnline ? 'text-white' : 'text-red-500'}
            />
          </div>
          <div className="mt-6 text-center z-10">
            <h3 className="text-sm font-bold tracking-widest text-[var(--text-primary)]">OPSMIND COGNITIVE CORE</h3>
            <p className="text-[10px] mt-1 text-[var(--text-muted)]">Autonomous Diagnostic Agent active on Host</p>
          </div>
        </div>

        {/* Right: SLA Compliance & AI Status Panel */}
        <GlassCard className="p-6 h-[380px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[var(--text-primary)] font-semibold">SLA Compliance</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] border border-[var(--accent-purple)]/20">
                99.8% MET
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-6">Aggregate Incident Recovery Time Target</p>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-secondary)]">Mean Time to Detection (MTTD)</span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">3.2 seconds</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-secondary)]">Mean Time to Heal (MTTH)</span>
                <span className="text-xs font-semibold text-green-500">8.5 seconds</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-secondary)]">AI Autonomous Success Rate</span>
                <span className="text-xs font-semibold text-[var(--accent-cyan)]">100.0%</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-color)] space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">Met SLA Ratio</span>
              <span className="text-green-500 font-semibold">99.1%</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">Missed SLA Ratio</span>
              <span className="text-red-500 font-semibold">0.9%</span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Metric Counters (Top layout) */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        {[
          { label: 'Monitored Services', value: systemMetrics?.totalServices ?? '0', icon: Server, color: 'var(--accent-purple)' },
          { label: 'Active Incidents', value: systemMetrics?.activeIncidents ?? '0', icon: ShieldAlert, color: systemMetrics?.activeIncidents && systemMetrics.activeIncidents > 0 ? '#ef4444' : 'var(--text-secondary)' },
          { label: 'Total Healed', value: systemMetrics?.totalHealed ?? '0', icon: CheckCircle2, color: '#10b981' },
          { label: 'Avg CPU load', value: systemMetrics ? `${systemMetrics.avgCpu.toFixed(1)}%` : '0%', icon: Cpu, color: 'var(--accent-cyan)' },
          { label: 'Avg Memory MB', value: systemMetrics ? `${systemMetrics.avgMemory.toFixed(0)}` : '0', icon: MemoryStick, color: 'var(--accent-blue)' },
          { label: 'Brain Status', value: isAiBrainOnline ? 'ONLINE' : 'OFFLINE', icon: Brain, color: isAiBrainOnline ? '#10b981' : '#ef4444' },
        ].map((item, idx) => (
          <GlassCard key={idx} className="p-4 flex flex-col justify-between min-h-[90px]">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                {item.label}
              </span>
              <item.icon size={14} style={{ color: item.color }} />
            </div>
            <p className="text-lg font-bold text-[var(--text-primary)] mt-2">{item.value}</p>
          </GlassCard>
        ))}
      </div>

      {/* Middle Section: System Line Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Cpu size={16} className="text-[var(--accent-purple)]" />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Host CPU Utilization Trend (%)
            </h2>
          </div>
          <LineChart
            data={cpuTrend}
            color="var(--accent-purple)"
            glowClass="chart-glow-purple"
            label="Host CPU"
            unit="%"
            height={200}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MemoryStick size={16} className="text-[var(--accent-cyan)]" />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Host Memory Utilization Trend (MB)
            </h2>
          </div>
          <LineChart
            data={memoryTrend}
            color="var(--accent-cyan)"
            glowClass="chart-glow-cyan"
            label="Memory"
            unit=" MB"
            height={200}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-[var(--accent-blue)]" />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Aggregate Request Rate Trend (RPS)
            </h2>
          </div>
          <LineChart
            data={requestRateTrend}
            color="var(--accent-blue)"
            glowClass="chart-glow-blue"
            label="Requests"
            unit=" rps"
            height={200}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-red-500" />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Aggregate Error Rate Trend (%)
            </h2>
          </div>
          <LineChart
            data={errorRateTrend}
            color="#ef4444"
            glowClass="chart-glow-red"
            label="Error Rate"
            unit="%"
            height={200}
          />
        </GlassCard>
      </div>

      {/* Bottom: Recent Incidents Timeline Activity Feed (Horizontal layout) */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert size={16} className="text-[var(--accent-purple)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Recent Incidents Feed</h2>
          </div>
          <button
            onClick={() => navigate('/incidents')}
            className="text-xs text-[var(--accent-cyan)] hover:underline flex items-center gap-1 cursor-pointer"
          >
            All Incidents <ChevronRight size={12} />
          </button>
        </div>

        {loadingIncidents ? (
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-custom">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-glass min-w-[280px] h-[110px]" />
            ))}
          </div>
        ) : incidents.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            No incidents logged. Everything is stable.
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-custom">
            {incidents.slice(0, 10).map((inc) => (
              <div
                key={inc.incidentId}
                onClick={() => navigate(`/incidents/${inc.incidentId}`)}
                className="glass-card p-4 min-w-[280px] max-w-[300px] cursor-pointer hover:border-[var(--accent-cyan)] hover:shadow-md transition-all flex flex-col justify-between"
                style={{ background: 'rgba(255,255,255,0.02)' }}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono font-bold text-[var(--accent-purple)]">
                      INC-{inc.incidentId.substring(0, 8)}
                    </span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded-full font-bold"
                      style={{
                        background: inc.status === 'HEALED' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                        color: inc.status === 'HEALED' ? '#10b981' : '#ef4444',
                      }}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">{inc.serviceName}</h4>
                </div>
                <div className="mt-4 pt-2 border-t border-[var(--border-color)] flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                  <span>Action: {inc.decisionType}</span>
                  <span>{new Date(inc.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
