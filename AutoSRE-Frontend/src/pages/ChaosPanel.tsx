import { useState, useEffect, useRef } from 'react';
import { Flame, Activity, ShieldAlert, Cpu, Database, RefreshCw, Terminal, CheckCircle2, Play, AlertOctagon } from 'lucide-react';
import GlassCard from '../components/glass/GlassCard';
import { injectChaos, getChaosStatus, resetChaos } from '../api/aiApi';
import type { ChaosStatusResponse } from '../types/api';

const CHAOS_TYPES = [
  {
    type: 'memory_leak',
    name: 'Memory Leak',
    description: 'Forces exponential heap allocation until OOM threshold is crossed.',
    defaultService: 'victim-memory-leak',
    icon: Cpu,
    color: '#ef4444',
  },
  {
    type: 'cpu_spike',
    name: 'CPU Intensive Spikes',
    description: 'Saturates core execution pools and locks the Python GIL.',
    defaultService: 'victim-python',
    icon: Activity,
    color: '#f97316',
  },
  {
    type: 'redis_timeout',
    name: 'Redis Connection Timeout',
    description: 'Saturates connection pool producing Redis timeouts and cascading stalls.',
    defaultService: 'victim-node',
    icon: Database,
    color: '#eab308',
  },
  {
    type: 'victim_crash',
    name: 'Victim Service Crash',
    description: 'Simulates direct container crash triggering immediate container reboot.',
    defaultService: 'victim-memory-leak',
    icon: AlertOctagon,
    color: '#a855f7',
  },
  {
    type: 'cascading_failure',
    name: 'Cascading Dependency Failure',
    description: 'Cascades error responses down the entire downstream path.',
    defaultService: 'victim-node',
    icon: ShieldAlert,
    color: '#ec4899',
  }
];

const PRESETS_PLAYBACKS = [
  {
    id: 'playback-oom',
    title: 'Out of Memory Self-Healing Loop',
    scenario: 'JVM Heap Exhaustion Anomaly',
    steps: [
      { label: '0s: Chaos Injected', text: 'Heap memory leak simulated on victim-memory-leak' },
      { label: '5s: Alert Fired', text: 'Prometheus scraper records JVM heap usage at 98.2%' },
      { label: '8s: AI Diagnosis', text: 'LangGraph Doctor identifies OutOfMemoryError in crash log dump' },
      { label: '12s: Decision Formulated', text: 'AI chooses RESTART with adjusted confidence 94% (influenced by past incident memory)' },
      { label: '15s: Self-Healing Triggered', text: 'Docker orchestrator restarts container, memory usage drops to 14.5%' },
      { label: '20s: Verification Successful', text: 'Ghost traffic verifier passes 10/10 probes. System healthy.' }
    ]
  },
  {
    id: 'playback-cpu',
    title: 'GIL CPU Core Lock Recovery',
    scenario: 'Python Worker Thread Congestion',
    steps: [
      { label: '0s: Chaos Injected', text: 'High-CPU stress thread lock triggered on victim-python' },
      { label: '4s: Anomaly Detected', text: 'Isolation Forest identifies CPU spike out of bounds (99.4% load)' },
      { label: '7s: LangGraph Surgeon', text: 'Surgeon node drafts configuration patch to expand thread pool limit' },
      { label: '11s: Validation Phase', text: 'Validator node verifies config structure, syntax is clean and passes tests' },
      { label: '15s: Auto-Deploy', text: 'Control Plane applies updated configs and rolling restarts worker pods' },
      { label: '25s: Prober Clear', text: 'Latency drops from 5200ms to 45ms. Remediation validated.' }
    ]
  }
];

export default function ChaosPanel() {
  const [activeService, setActiveService] = useState('victim-memory-leak');
  const [injecting, setInjecting] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [status, setStatus] = useState<ChaosStatusResponse>({ active_injections: [], timeline: [] });
  const [selectedPlayback, setSelectedPlayback] = useState<string | null>('playback-oom');
  const terminalContainerRef = useRef<HTMLDivElement>(null);

  // Poll status every 3 seconds
  useEffect(() => {
    let active = true;
    const fetchStatus = async () => {
      try {
        const data = await getChaosStatus();
        if (active) {
          setStatus(data);
        }
      } catch (err) {
        console.error('Failed to get chaos status:', err);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Scroll terminal logs container to bottom when timeline updates
  useEffect(() => {
    if (terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight;
    }
  }, [status.timeline]);

  const handleInject = async (type: string, defaultService: string) => {
    setInjecting(type);
    try {
      await injectChaos(type, activeService || defaultService);
      const data = await getChaosStatus();
      setStatus(data);
    } catch (err) {
      console.error('Chaos injection failed:', err);
    } finally {
      setInjecting(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetChaos();
      const data = await getChaosStatus();
      setStatus(data);
    } catch (err) {
      console.error('Chaos reset failed:', err);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="fade-in space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Flame className="text-red-500 animate-pulse" size={24} /> Chaos Engineering & Resiliency Panel
          </h1>
          <p className="text-sm mt-1 text-[var(--text-secondary)]">
            Inject synthetic faults to validate the platform's self-healing mechanisms and watch the real-time SRE response.
          </p>
        </div>
        <button
          onClick={handleReset}
          disabled={resetting}
          className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border border-red-500/30 text-red-400 bg-red-950/10 hover:bg-red-900/20 cursor-pointer transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={resetting ? 'animate-spin' : ''} /> Reset All Chaos Faults
        </button>
      </div>

      {/* Target service picker */}
      <GlassCard className="p-4 flex flex-wrap items-center gap-4 border-l-3 border-[var(--accent-banana)]">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)]">Target Microservice:</span>
        <div className="flex gap-2">
          {['victim-memory-leak', 'victim-python', 'victim-node', 'victim-unfixable'].map((service) => (
            <button
              key={service}
              onClick={() => setActiveService(service)}
              className={`text-[11px] font-mono font-semibold px-3 py-2 rounded-lg border transition-all cursor-pointer ${
                activeService === service
                  ? 'border-[var(--accent-banana)] bg-[rgba(180,255,50,0.1)] text-[var(--accent-banana)] font-bold'
                  : 'border-white/5 bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'
              }`}
            >
              {service}
            </button>
          ))}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Chaos Control Deck */}
        <div className="lg:col-span-7 space-y-6">
          <GlassCard className="p-6">
            <h2 className="text-sm font-bold mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <Flame size={16} className="text-red-500" /> Chaos Injection Cockpit
            </h2>
            <div className="space-y-4">
              {CHAOS_TYPES.map((chaos) => {
                const isCurrentlyActive = status.active_injections.includes(chaos.type);
                const IconComponent = chaos.icon;
                return (
                  <div
                    key={chaos.type}
                    className="p-4 rounded-xl border transition-all duration-300 flex items-center justify-between gap-4"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.01)',
                      borderColor: isCurrentlyActive ? `${chaos.color}30` : 'var(--border-color)',
                      boxShadow: isCurrentlyActive ? `0 0 15px ${chaos.color}10` : 'none',
                    }}
                  >
                    <div className="flex gap-3.5 items-start">
                      <div
                        className="p-2.5 rounded-xl shrink-0"
                        style={{
                          backgroundColor: `${chaos.color}15`,
                          color: chaos.color,
                        }}
                      >
                        <IconComponent size={20} className={isCurrentlyActive ? 'animate-pulse' : ''} />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
                          {chaos.name}
                          {isCurrentlyActive && (
                            <span
                              className="text-[9px] font-bold font-mono px-2 py-0.5 rounded-full uppercase tracking-wider text-black blink"
                              style={{ backgroundColor: chaos.color }}
                            >
                              Active Fault
                            </span>
                          )}
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1 max-w-md leading-relaxed">
                          {chaos.description}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleInject(chaos.type, chaos.defaultService)}
                      disabled={injecting === chaos.type || isCurrentlyActive}
                      className="px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-black shrink-0 transition-all cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: isCurrentlyActive ? 'transparent' : chaos.color,
                        color: isCurrentlyActive ? chaos.color : '#000',
                        border: isCurrentlyActive ? `1px solid ${chaos.color}` : 'none',
                        boxShadow: isCurrentlyActive ? 'none' : `0 0 12px ${chaos.color}40`,
                      }}
                    >
                      {isCurrentlyActive ? 'Active' : injecting === chaos.type ? 'Injecting...' : 'Inject'}
                    </button>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Interactive Playbacks */}
          <GlassCard className="p-6">
            <h2 className="text-sm font-bold mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <Play size={16} className="text-[var(--accent-cyan)]" /> Self-Healing Playback Simulator
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PRESETS_PLAYBACKS.map((pb) => (
                <div
                  key={pb.id}
                  onClick={() => setSelectedPlayback(pb.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedPlayback === pb.id
                      ? 'border-[var(--accent-cyan)] bg-[rgba(6,182,212,0.06)]'
                      : 'border-white/5 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <h3 className="text-xs font-bold text-[var(--text-primary)]">{pb.title}</h3>
                  <p className="text-[10px] text-[var(--accent-cyan)] mt-1 font-mono font-semibold">{pb.scenario}</p>
                </div>
              ))}
            </div>

            {selectedPlayback && (
              <div className="mt-5 p-4 rounded-xl border border-white/5 bg-black/40 space-y-3.5 fade-in">
                <h4 className="text-[10px] uppercase tracking-widest text-[var(--text-muted)] font-bold">Execution Steps:</h4>
                <div className="relative pl-4 border-l border-white/10 space-y-4">
                  {PRESETS_PLAYBACKS.find(p => p.id === selectedPlayback)?.steps.map((step, idx) => (
                    <div key={idx} className="relative">
                      <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 border-cyan-500 bg-black" />
                      <p className="text-xs font-mono font-bold text-[var(--accent-cyan)]">{step.label}</p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">{step.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Right Column: Live Timeline & Terminal Logs */}
        <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
          {/* Scrollable Green-Phosphor Terminal */}
          <GlassCard className="p-5 flex-1 flex flex-col min-h-[380px] bg-black border border-emerald-500/20">
            <div className="flex items-center justify-between mb-3.5 border-b border-emerald-500/20 pb-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 flex items-center gap-2">
                <Terminal size={14} className="animate-pulse" /> SRE AI Orchestrator stdout
              </span>
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/30" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/30" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/30" />
              </div>
            </div>

            <div ref={terminalContainerRef} className="flex-1 overflow-y-auto text-emerald-400 font-mono text-[11px] leading-relaxed space-y-2 scrollbar-custom max-h-[380px] pr-2">
              <p className="text-[var(--text-muted)]">[info] OpsMind AutoSRE AI Agent logs initialized...</p>
              <p className="text-[var(--text-muted)]">[info] Listening to incident queue in Spring Boot...</p>
              {status.timeline && status.timeline.length > 0 ? (
                status.timeline.map((item, idx) => (
                  <div key={idx} className="border-l border-emerald-500/20 pl-2.5 py-1">
                    <p className="text-emerald-500 font-bold">[{new Date(item.timestamp).toLocaleTimeString()}] [{item.type.toUpperCase()}]</p>
                    <p className="text-emerald-300 font-semibold">{item.event}</p>
                    <p className="text-emerald-400/80 text-[10px]">{item.description}</p>
                  </div>
                ))
              ) : (
                <p className="text-emerald-600/70 italic">[idle] No active faults. Heartbeat healthy. Probing services...</p>
              )}
            </div>
          </GlassCard>

          {/* SRE Healing Remediation Status Timeline */}
          <GlassCard className="p-5">
            <h2 className="text-sm font-bold mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[var(--accent-banana)]" /> Healing Timeline Tracker
            </h2>
            <div className="space-y-4">
              {status.timeline && status.timeline.length > 0 ? (
                status.timeline.slice(-3).reverse().map((event, idx) => {
                  let badgeColor = 'bg-white/5 text-[var(--text-secondary)] border-white/5';
                  if (event.status === 'active') badgeColor = 'bg-red-500/10 text-red-400 border-red-500/20';
                  else if (event.status === 'healing') badgeColor = 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
                  else if (event.status === 'resolved') badgeColor = 'bg-green-500/10 text-green-400 border-green-500/20';

                  return (
                    <div key={idx} className="flex gap-3 items-start border-b border-white/5 pb-3.5 last:border-b-0 last:pb-0">
                      <div className="mt-1">
                        <span className={`text-[9px] font-bold font-mono px-2 py-0.5 rounded border uppercase tracking-wider ${badgeColor}`}>
                          {event.status}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-[var(--text-primary)]">{event.event}</h4>
                        <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">{event.description}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 text-xs text-[var(--text-muted)] italic">
                  No failures detected. Proactive health checks passing.
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
