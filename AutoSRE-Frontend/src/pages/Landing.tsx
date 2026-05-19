import { useNavigate } from 'react-router-dom';
import { useSystemStore } from '../store/systemStore';
import EarthCanvas from '../components/canvas/EarthCanvas';
import LineChart from '../components/charts/LineChart';
import GlassCard from '../components/glass/GlassCard';
import { Server, AlertTriangle, Cpu, MemoryStick, Brain, ChevronRight } from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();
  const { systemMetrics, isAiBrainOnline, cpuTrend, memoryTrend } = useSystemStore();

  const kpis = [
    {
      label: 'Total Monitored Services',
      value: systemMetrics?.totalServices ?? 0,
      icon: Server,
      color: 'var(--accent-cyan)',
    },
    {
      label: 'Active Failures Detected',
      value: systemMetrics?.activeIncidents ?? 0,
      icon: AlertTriangle,
      color: '#ef4444',
    },
    {
      label: 'Host System CPU Load',
      value: `${(systemMetrics?.avgCpu ?? 0.0).toFixed(1)}%`,
      icon: Cpu,
      color: 'var(--accent-purple)',
    },
    {
      label: 'Resident RAM Load',
      value: `${Math.round(systemMetrics?.avgMemory ?? 0.0)} MB`,
      icon: MemoryStick,
      color: 'var(--accent-blue)',
    },
  ];

  return (
    <div className="fade-in space-y-12 relative">
      {/* Background Milky Way Image Overlay */}
      <div 
        className="absolute top-[-80px] left-0 w-full h-[720px] pointer-events-none opacity-65 bg-no-repeat bg-[center_top] bg-cover -z-10"
        style={{ 
          backgroundImage: 'url("/milky-way.png")',
          maskImage: 'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.8) 25%, rgba(0,0,0,1) 60%), radial-gradient(ellipse at 70% top, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 85%)',
          WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.8) 25%, rgba(0,0,0,1) 60%), radial-gradient(ellipse at 70% top, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 85%)',
          maskComposite: 'intersect',
          WebkitMaskComposite: 'source-in'
        }}
      />

      {/* 3D Earth Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center pt-4">
        {/* Left CTA Column */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] border border-[var(--accent-purple)]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-purple)] animate-ping" />
            Autonomous Orchestration v2.0
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
            AutoSRE <br />
            <span className="bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-purple)] bg-clip-text text-transparent">
              Mission Control
            </span>
          </h1>
          <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg">
            A production-grade autonomous agent platform that continuously monitors microservices, diagnoses failures via RAG-memory logs, and deploys precise code patches or policy healing workflows dynamically.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white transition-all hover:brightness-110"
              style={{
                background: 'linear-gradient(135deg, var(--accent-purple), #a855f7)',
                cursor: 'pointer',
                boxShadow: '0 0 16px var(--glow-color)',
              }}
            >
              Launch Dashboard <ChevronRight size={16} />
            </button>
            <button
              onClick={() => navigate('/register')}
              className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold transition-all"
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                cursor: 'pointer',
              }}
            >
              Protect New Service
            </button>
          </div>
        </div>

        {/* Right Canvas Column */}
        <div className="relative flex justify-center items-center w-full">
          {/* Subtle radial light back-glow */}
          <div className="absolute w-[500px] h-[500px] rounded-full bg-[var(--accent-purple)]/8 blur-[100px]" />
          <EarthCanvas isOnline={isAiBrainOnline} />
        </div>
      </div>

      {/* Sub-Hero KPI Fold */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Live Telemetry Folders
          </p>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
            <Brain
              size={13}
              className={isAiBrainOnline ? 'text-[var(--accent-cyan)]' : 'text-red-500'}
            />
            <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase">
              AI Cognitive Status: {isAiBrainOnline ? 'Active' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Dynamic KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {kpis.map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <GlassCard key={idx} className="p-5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                    {kpi.label}
                  </span>
                  <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">{kpi.value}</p>
                </div>
                <Icon size={24} style={{ color: kpi.color }} />
              </GlassCard>
            );
          })}
        </div>
      </div>

      {/* Global Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Cpu size={16} className="text-[var(--accent-purple)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">System-Wide CPU Loading (%)</h2>
          </div>
          <LineChart
            data={cpuTrend}
            color="var(--accent-purple)"
            glowClass="chart-glow-purple"
            label="System CPU"
            unit="%"
            height={200}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MemoryStick size={16} className="text-[var(--accent-cyan)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">System-Wide Resident Memory (MB)</h2>
          </div>
          <LineChart
            data={memoryTrend}
            color="var(--accent-cyan)"
            glowClass="chart-glow-cyan"
            label="System RAM"
            unit=" MB"
            height={200}
          />
        </GlassCard>
      </div>
    </div>
  );
}
