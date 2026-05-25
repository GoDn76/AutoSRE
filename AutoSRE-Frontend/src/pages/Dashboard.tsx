import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Server, AlertTriangle, Cpu, MemoryStick, Brain,
  Activity, ShieldAlert, ChevronRight, CheckCircle2,
  Wrench, Terminal, RotateCcw, Database, X
} from 'lucide-react';
import { getIncidents, getServices } from '../api/controlApi';
import { useSystemStore } from '../store/systemStore';
import GlassCard from '../components/glass/GlassCard';
import LineChart from '../components/charts/LineChart';
import type { IncidentResponse } from '../types/api';

// Stitch & Flow network visualization SVG
function StitchFlowNetwork({ isOnline }: { isOnline: boolean }) {
  const nodeColor = isOnline ? '#b4ff32' : '#ef4444';
  const lineColor = isOnline ? 'rgba(180, 255, 50, 0.15)' : 'rgba(239, 68, 68, 0.15)';
  const services = [
    { id: 'python', x: 60, y: 30, label: 'Python' },
    { id: 'node', x: 240, y: 30, label: 'Node' },
    { id: 'memory', x: 60, y: 120, label: 'Memory' },
    { id: 'config', x: 240, y: 120, label: 'Config' },
  ];
  const brainPos = { x: 150, y: 75 };

  return (
    <svg width="100%" height="160" viewBox="0 0 300 160" fill="none">
      <defs>
        <radialGradient id="brainGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={nodeColor} stopOpacity="0.3" />
          <stop offset="100%" stopColor={nodeColor} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Flow lines from each service to brain */}
      {services.map((s) => (
        <line key={s.id} x1={s.x} y1={s.y} x2={brainPos.x} y2={brainPos.y}
          stroke={lineColor} strokeWidth="1" strokeDasharray="4 3">
          <animate attributeName="stroke-dashoffset" from="0" to="-14" dur="2s" repeatCount="indefinite" />
        </line>
      ))}
      {/* Brain center glow */}
      <circle cx={brainPos.x} cy={brainPos.y} r="30" fill="url(#brainGlow)" />
      <circle cx={brainPos.x} cy={brainPos.y} r="14" fill="none" stroke={nodeColor} strokeWidth="1.5" opacity="0.6" />
      <text x={brainPos.x} y={brainPos.y + 4} textAnchor="middle" fontSize="8" fontWeight="700" fill={nodeColor}>AI</text>
      {/* Service nodes */}
      {services.map((s) => (
        <g key={s.id}>
          <circle cx={s.x} cy={s.y} r="10" fill="none" stroke={nodeColor} strokeWidth="1" opacity="0.4" />
          <circle cx={s.x} cy={s.y} r="3" fill={nodeColor} opacity="0.7" />
          <text x={s.x} y={s.y + 22} textAnchor="middle" fontSize="7" fill="var(--text-muted)">{s.label}</text>
        </g>
      ))}
    </svg>
  );
}

// Multiple Tools Extension Panel
function ToolsExtensionPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const tools = [
    { icon: RotateCcw, label: 'Restart Service', desc: 'Force restart a target container', color: 'var(--accent-cyan)' },
    { icon: Terminal, label: 'Run Diagnostics', desc: 'Execute health check probes', color: 'var(--accent-banana)' },
    { icon: Database, label: 'Flush Cache', desc: 'Purge Redis/Memcached layers', color: 'var(--accent-purple)' },
    { icon: Wrench, label: 'Scale Workers', desc: 'Adjust replica count dynamically', color: 'var(--accent-blue)' },
  ];

  return (
    <div
      className={`tools-panel ${isOpen ? 'open' : 'closed'} fixed top-[56px] right-0 bottom-0 w-[320px] z-20 p-6 flex flex-col gap-4 overflow-y-auto scrollbar-custom`}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">SRE Toolbox</h3>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:scale-110 transition-transform"
          style={{ color: 'var(--text-muted)', cursor: 'pointer', background: 'transparent', border: 'none' }}
        >
          <X size={16} />
        </button>
      </div>
      <p className="text-[10px] text-[var(--text-muted)] -mt-2 mb-2">Quick manual interventions & recovery commands</p>
      {tools.map((tool, i) => (
        <button
          key={i}
          className="glass-card p-4 text-left flex items-start gap-3 w-full transition-all hover:scale-[1.02]"
          style={{
            cursor: 'pointer',
            border: '1px solid var(--border-color)',
            background: 'var(--card-bg)',
          }}
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
            style={{ background: `${tool.color}10`, border: `1px solid ${tool.color}20` }}
          >
            <tool.icon size={16} style={{ color: tool.color }} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">{tool.label}</p>
            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{tool.desc}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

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
  const [services, setServices] = useState<any[]>([]);
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [toolsPanelOpen, setToolsPanelOpen] = useState(false);

  useEffect(() => {
    const fetchDashboardData = () => {
      Promise.all([
        getIncidents(),
        getServices()
      ])
        .then(([incidentsData, servicesData]) => {
          setIncidents(incidentsData || []);
          setServices(servicesData || []);
        })
        .catch((err) => console.error('Failed to fetch dashboard data:', err))
        .finally(() => setLoadingIncidents(false));
    };

    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(interval);
  }, []);

  const totalNodes = services.length || 4;
  const runningNodes = services.filter(s => s.status === 'RUNNING').length;

  return (
    <div className="fade-in space-y-8">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]" style={{ letterSpacing: '-0.02em' }}>SRE Mission Control</h1>
          <p className="text-sm mt-1 text-[var(--text-secondary)]">
            Real-time system health telemetry and autonomous AI-powered healing insights
          </p>
        </div>
        <button
          onClick={() => setToolsPanelOpen(!toolsPanelOpen)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all hover:scale-105"
          style={{
            background: 'rgba(180, 255, 50, 0.06)',
            border: '1px solid rgba(180, 255, 50, 0.12)',
            color: 'var(--accent-banana)',
            cursor: 'pointer',
          }}
        >
          <Wrench size={14} />
          Tools
        </button>
      </div>

      {/* Tools Extension Panel */}
      <ToolsExtensionPanel isOpen={toolsPanelOpen} onClose={() => setToolsPanelOpen(false)} />

      {/* Hero Centerpiece Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        {/* Left: Production Cluster Status */}
        <GlassCard className="p-6 h-[380px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Management Cluster</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{
                background: 'rgba(180, 255, 50, 0.08)',
                color: 'var(--accent-banana)',
                border: '1px solid rgba(180, 255, 50, 0.15)',
              }}>
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-6">Docker · localhost (Auto-Scale)</p>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">Dynamic Discovery Nodes</span>
                  <span className="font-semibold" style={{ color: runningNodes < totalNodes ? '#ef4444' : 'var(--accent-banana)' }}>
                    {runningNodes} / {totalNodes} Registered
                  </span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: 'var(--border-color)' }}>
                  <div
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{
                      width: `${(runningNodes / totalNodes) * 100}%`,
                      background: runningNodes < totalNodes ? '#ef4444' : 'var(--accent-banana)'
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">System CPU Load</span>
                  <span className="font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                    {systemMetrics ? systemMetrics.avgCpu.toFixed(1) : '0'}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: 'var(--border-color)' }}>
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${systemMetrics ? Math.min(systemMetrics.avgCpu, 100) : 0}%`, background: 'var(--accent-cyan)' }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">Resident RAM Capacity</span>
                  <span className="font-semibold" style={{ color: 'var(--accent-purple)' }}>
                    {systemMetrics ? systemMetrics.avgMemory.toFixed(0) : '0'} MB
                  </span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: 'var(--border-color)' }}>
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${systemMetrics ? Math.min((systemMetrics.avgMemory / 16000) * 100, 100) : 0}%`, background: 'var(--accent-purple)' }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between text-xs" style={{ borderTop: '1px solid var(--border-color)' }}>
            <span className="text-[var(--text-muted)]">Target Discovery Type</span>
            <span className="font-mono" style={{ color: 'var(--accent-banana)', fontSize: 11 }}>HTTP SD Discovery</span>
          </div>
        </GlassCard>

        {/* Centerpiece: Stitch & Flow Network with Globe */}
        <div className="flex flex-col items-center justify-center h-[380px] relative">
          <div className="globe-ring-1" />
          <div className="globe-ring-2" />
          <div
            className="centerpiece-globe flex items-center justify-center"
            style={!isAiBrainOnline ? {
              background: 'radial-gradient(circle at 30% 30%, #ef4444 0%, #b91c1c 50%, #450a0a 100%)',
              boxShadow: '0 0 100px rgba(239, 68, 68, 0.35), inset -20px -20px 50px rgba(0, 0, 0, 0.9), inset 20px 20px 50px rgba(255, 255, 255, 0.15)'
            } : {}}
          >
            <div className={`absolute inset-0 rounded-full blur-xl animate-pulse ${isAiBrainOnline ? 'bg-[#b4ff32]/15' : 'bg-red-500/15'}`} />
            <Brain
              size={56}
              className={isAiBrainOnline ? 'text-[#0a0f0a]' : 'text-red-500'}
            />
          </div>
          {/* Stitch & Flow network below globe */}
          <div className="w-full mt-4 z-10">
            <StitchFlowNetwork isOnline={isAiBrainOnline} />
          </div>
          <div className="text-center z-10 -mt-2">
            <h3 className="text-[10px] font-bold tracking-widest" style={{ color: 'var(--accent-banana)' }}>OPSMIND COGNITIVE CORE</h3>
            <p className="text-[9px] mt-0.5 text-[var(--text-muted)]">Autonomous Diagnostic Agent active</p>
          </div>
        </div>

        {/* Right: SLA Compliance */}
        <GlassCard className="p-6 h-[380px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">SLA Compliance</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{
                background: 'rgba(0, 229, 204, 0.08)',
                color: 'var(--accent-cyan)',
                border: '1px solid rgba(0, 229, 204, 0.15)',
              }}>
                99.8% MET
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-6">Aggregate Incident Recovery Time Target</p>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-secondary)]">Mean Time to Detection</span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">3.2 seconds</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-secondary)]">Mean Time to Heal</span>
                <span className="text-xs font-semibold" style={{ color: 'var(--accent-banana)' }}>8.5 seconds</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-secondary)]">AI Autonomous Success Rate</span>
                <span className="text-xs font-semibold" style={{ color: 'var(--accent-cyan)' }}>100.0%</span>
              </div>
            </div>
          </div>

          <div className="pt-4 space-y-2" style={{ borderTop: '1px solid var(--border-color)' }}>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">Met SLA Ratio</span>
              <span className="font-semibold" style={{ color: 'var(--accent-banana)' }}>99.1%</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">Missed SLA Ratio</span>
              <span className="text-red-500 font-semibold">0.9%</span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Metric Counters */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        {[
          { label: 'Monitored Services', value: systemMetrics?.totalServices ?? '0', icon: Server, color: 'var(--accent-banana)' },
          { label: 'Active Incidents', value: systemMetrics?.activeIncidents ?? '0', icon: ShieldAlert, color: systemMetrics?.activeIncidents && systemMetrics.activeIncidents > 0 ? '#ef4444' : 'var(--text-secondary)' },
          { label: 'Total Healed', value: systemMetrics?.totalHealed ?? '0', icon: CheckCircle2, color: 'var(--accent-cyan)' },
          { label: 'Avg CPU Load', value: systemMetrics ? `${systemMetrics.avgCpu.toFixed(1)}%` : '0%', icon: Cpu, color: 'var(--accent-purple)' },
          { label: 'Avg Memory MB', value: systemMetrics ? `${systemMetrics.avgMemory.toFixed(0)}` : '0', icon: MemoryStick, color: 'var(--accent-blue)' },
          { label: 'Brain Status', value: isAiBrainOnline ? 'ONLINE' : 'OFFLINE', icon: Brain, color: isAiBrainOnline ? 'var(--accent-banana)' : '#ef4444' },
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

      {/* System Line Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Cpu size={16} style={{ color: 'var(--accent-banana)' }} />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Host CPU Utilization Trend (%)
            </h2>
          </div>
          <LineChart data={cpuTrend} color="var(--accent-banana)" glowClass="chart-glow-purple" label="Host CPU" unit="%" height={200} />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MemoryStick size={16} style={{ color: 'var(--accent-cyan)' }} />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Host Memory Utilization Trend (MB)
            </h2>
          </div>
          <LineChart data={memoryTrend} color="var(--accent-cyan)" glowClass="chart-glow-cyan" label="Memory" unit=" MB" height={200} />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} style={{ color: 'var(--accent-blue)' }} />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Aggregate Request Rate Trend (RPS)
            </h2>
          </div>
          <LineChart data={requestRateTrend} color="var(--accent-blue)" glowClass="chart-glow-blue" label="Requests" unit=" rps" height={200} />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-red-500" />
            <h2 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
              Aggregate Error Rate Trend (%)
            </h2>
          </div>
          <LineChart data={errorRateTrend} color="#ef4444" glowClass="chart-glow-red" label="Error Rate" unit="%" height={200} />
        </GlassCard>
      </div>

      {/* Recent Incidents Feed */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert size={16} style={{ color: 'var(--accent-banana)' }} />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Recent Incidents Feed</h2>
          </div>
          <button
            onClick={() => navigate('/incidents')}
            className="text-xs hover:underline flex items-center gap-1 cursor-pointer"
            style={{ color: 'var(--accent-banana)', background: 'none', border: 'none' }}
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
                className="glass-card p-4 min-w-[280px] max-w-[300px] cursor-pointer transition-all flex flex-col justify-between"
                style={{
                  background: 'rgba(180, 255, 50, 0.01)',
                  borderColor: 'var(--border-color)',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(180, 255, 50, 0.15)';
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)';
                  (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                }}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono font-bold" style={{ color: 'var(--accent-banana)' }}>
                      INC-{inc.incidentId.substring(0, 8)}
                    </span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded-full font-bold"
                      style={{
                        background: inc.status === 'HEALED' ? 'rgba(0, 229, 204, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                        color: inc.status === 'HEALED' ? 'var(--accent-cyan)' : '#ef4444',
                      }}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">{inc.serviceName}</h4>
                </div>
                <div className="mt-4 pt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)]" style={{ borderTop: '1px solid var(--border-color)' }}>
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
