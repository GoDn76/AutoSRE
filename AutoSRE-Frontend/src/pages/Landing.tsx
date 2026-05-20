import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSystemStore } from '../store/systemStore';
import LineChart from '../components/charts/LineChart';
import GlassCard from '../components/glass/GlassCard';
import { 
  Server, AlertTriangle, Cpu, MemoryStick, ChevronRight, 
  Database, CheckCircle, Zap, Shield 
} from 'lucide-react';

interface TerminalLogLine {
  text: string;
  color: string;
  bold?: boolean;
  fontStyle?: 'normal' | 'italic';
}

// Log sequences for SRE Agent Terminal Simulator
const terminalScenarios: Record<'leak' | 'exception' | 'drift', TerminalLogLine[]> = {
  leak: [
    { text: '[00:01:02] SCRAPER: Monitored victim-python memory load rising rapidly...', color: 'var(--text-secondary)' },
    { text: '[00:01:05] ANALYZER: Memory consumption exceeded critical threshold: 91.4%', color: '#ef4444' },
    { text: '[00:01:07] BRAIN: Querying Vector RAG Memory store for incident signatures...', color: 'var(--accent-banana)' },
    { text: '[00:01:09] RAG: Match found! INC-4927 (Memory leak resolved by container restart)', color: 'var(--accent-cyan)' },
    { text: '[00:01:11] EXECUTOR: Running remediation playbook... restarting service container', color: 'var(--accent-banana)' },
    { text: '[00:01:13] ORCHESTRATOR: Health probe verified container state. Status: RUNNING', color: '#10b981' },
    { text: '[00:01:15] VERIFICATION: Memory load stabilized at 14.2%. REMEDIATION SUCCESSFUL.', color: '#10b981', bold: true }
  ],
  exception: [
    { text: '[00:02:10] SCRAPER: HTTP error rate spike detected (502 Bad Gateway)...', color: '#ef4444' },
    { text: '[00:02:12] TELEMETRY: Traceback discovered in service log stream...', color: 'var(--text-secondary)' },
    { text: '[00:02:14] LOGS: "KeyError: \'api_key\' at router.py line 45"', color: '#ef4444', fontStyle: 'italic' },
    { text: '[00:02:16] BRAIN: Synthesizing hotpatch code diff correction...', color: 'var(--accent-banana)' },
    { text: '[00:02:18] EXECUTOR: Deploying hotpatch code diff to container workspace...', color: 'var(--accent-cyan)' },
    { text: '[00:02:21] PROBE: Testing endpoints /health... response: 200 OK', color: '#10b981' },
    { text: '[00:02:23] VERIFICATION: Error rate stabilized at 0.00%. SYSTEM COMPLIANT.', color: '#10b981', bold: true }
  ],
  drift: [
    { text: '[00:03:01] SCRAPER: Configuration mismatch detected on port replica set...', color: 'var(--text-secondary)' },
    { text: '[00:03:03] ANALYZER: Config drift found: actual state replicas=2, target state replicas=5', color: '#f59e0b' },
    { text: '[00:03:05] BRAIN: Checking policy authority database permissions...', color: 'var(--accent-banana)' },
    { text: '[00:03:07] EXECUTOR: Executing autoscaling script. Scaling replicas to 5...', color: 'var(--accent-cyan)' },
    { text: '[00:03:09] DOCKER: Scaled victim-python replication factor successfully.', color: 'var(--accent-cyan)' },
    { text: '[00:03:11] VERIFICATION: Policy synced. Replicas active: 5/5. REMEDIATION SUCCESSFUL.', color: '#10b981', bold: true }
  ]
};

import { useState, useEffect } from 'react';

export default function Landing() {
  const navigate = useNavigate();
  const { cpuTrend } = useSystemStore();

  // Simulator State
  const [activeScenario, setActiveScenario] = useState<'leak' | 'exception' | 'drift'>('leak');
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogLine[]>([]);
  const [logIndex, setLogIndex] = useState(0);

  // Typewriter log effect
  useEffect(() => {
    setTerminalLogs([]);
    setLogIndex(0);
  }, [activeScenario]);

  useEffect(() => {
    const currentScenarioLogs = terminalScenarios[activeScenario];
    if (logIndex < currentScenarioLogs.length) {
      const timer = setTimeout(() => {
        setTerminalLogs((prev) => [...prev, currentScenarioLogs[logIndex]]);
        setLogIndex(logIndex + 1);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [logIndex, activeScenario]);

  // Animation variants for viewport reveal
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 80,
        damping: 15,
      },
    },
  } as const;

  return (
    <div className="relative pb-16 overflow-hidden min-h-screen">
      {/* Full-Screen Page Background Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 w-full h-full object-cover pointer-events-none z-0 opacity-80"
      >
        <source src="/assets/hero-bg01.mp4" type="video/mp4" />
      </video>

      {/* Full-Screen Cyber-Carbon & Dark Gradient Overlays to preserve readability */}
      <div className="fixed inset-0 z-10 bg-gradient-to-b from-[#050607]/60 via-[#050608]/70 to-[#07080c]/80 pointer-events-none" />
      <div className="fixed inset-0 z-10 bg-[radial-gradient(circle_at_75%_35%,rgba(180,255,50,0.02),transparent_60%)] pointer-events-none" />

      {/* Background Grid & Blur Highlights */}
      <div className="fixed inset-0 scanline-grid opacity-30 pointer-events-none z-10" />
      <div className="fixed top-[20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[var(--accent-banana)]/3 blur-[150px] pointer-events-none z-10" />
      <div className="fixed bottom-[10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[var(--accent-cyan)]/3 blur-[150px] pointer-events-none z-10" />

      {/* Relative content wrapper to sit on top of the z-10 overlays */}
      <div className="relative z-20 space-y-20">
        {/* Hero Section Container (Glassmorphic) */}
        <section className="relative overflow-hidden rounded-3xl border border-white/5 bg-transparent p-8 md:p-12 flex items-center min-h-[640px]">
          {/* Subtle inner radial glow */}
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_75%_35%,rgba(180,255,50,0.02),transparent_60%)]" />

          {/* Hero Section Content (Z-10 to stack above inner highlights) */}
          <motion.div 
            className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
          {/* Left Call to Action Panel */}
          <motion.div className="lg:col-span-6 space-y-6" variants={itemVariants}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[var(--accent-banana)]/8 border border-[var(--accent-banana)]/20"
                 style={{ boxShadow: '0 0 15px var(--glow-banana)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-banana)] animate-ping" />
              Autonomous Remediation v2.0
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
              Self-Healing Systems <br />
              <span className="bg-gradient-to-r from-[var(--accent-banana)] to-[var(--accent-cyan)] bg-clip-text text-transparent">
                Engineered for SREs
              </span>
            </h1>
            <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg">
              Stop manually parsing logs and writing one-off recovery scripts. OpsMind continuously scrapes system telemetry, query-matches failure logs using AI vector memory search, and deploys automatic hotpatches and container actions.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold transition-all hover:scale-105 active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
                  color: '#0a0f0a',
                  cursor: 'pointer',
                  boxShadow: '0 0 20px var(--glow-banana)',
                }}
              >
                Launch Dashboard <ChevronRight size={16} />
              </button>
              <button
                onClick={() => navigate('/register')}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold transition-all hover:bg-white/10 active:scale-95"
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
          </motion.div>

          {/* Right Console Simulator Column */}
          <motion.div className="lg:col-span-6 flex flex-col items-center" variants={itemVariants}>
            <div className="w-full max-w-lg glass-card overflow-hidden flex flex-col border border-[var(--border-color)]"
                 style={{ boxShadow: '0 20px 50px rgba(0,0,0,0.4), 0 0 30px var(--glow-banana)' }}>
              
              {/* Terminal Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-color)] bg-black/40">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/80" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                  <div className="w-3 h-3 rounded-full bg-green-500/80" />
                  <span className="text-[10px] font-mono text-[var(--text-muted)] ml-2 uppercase font-semibold">OPSMIND COGNITIVE WORKSPACE</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-green-500 font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> LIVE SIM
                </div>
              </div>

              {/* Scenario Picker Tab Row */}
              <div className="flex border-b border-[var(--border-color)] bg-black/25">
                {(['leak', 'exception', 'drift'] as const).map((scen) => (
                  <button
                    key={scen}
                    onClick={() => setActiveScenario(scen)}
                    className="flex-1 py-2 text-[10px] font-bold tracking-wider font-mono uppercase transition-colors"
                    style={{
                      background: activeScenario === scen ? 'rgba(180, 255, 50, 0.04)' : 'transparent',
                      color: activeScenario === scen ? 'var(--accent-banana)' : 'var(--text-secondary)',
                      borderBottom: activeScenario === scen ? '2px solid var(--accent-banana)' : 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {scen === 'leak' && 'Memory Leak'}
                    {scen === 'exception' && 'Code Exception'}
                    {scen === 'drift' && 'Replica Drift'}
                  </button>
                ))}
              </div>

              {/* Terminal Screen Console */}
              <div className="p-5 font-mono text-[11px] h-60 bg-black/75 overflow-y-auto scrollbar-custom space-y-2 flex flex-col justify-start">
                <AnimatePresence>
                  {terminalLogs.map((log, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3 }}
                      style={{
                        color: log.color,
                        fontWeight: log.bold ? 'bold' : 'normal',
                        fontStyle: log.fontStyle ?? 'normal',
                        textShadow: log.bold ? '0 0 8px rgba(16, 185, 129, 0.3)' : 'none'
                      }}
                    >
                      {log.text}
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                {/* Pulsing blinking caret indicator */}
                {logIndex < terminalScenarios[activeScenario].length ? (
                  <div className="flex items-center gap-1 mt-1 text-[var(--text-muted)]">
                    <span>Thinking...</span>
                    <span className="w-1.5 h-3.5 bg-[var(--text-muted)] animate-pulse" />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 mt-2.5 px-3 py-2 rounded-lg bg-green-500/5 border border-green-500/10 text-green-400 font-bold justify-center text-[10px]">
                    <CheckCircle size={12} /> REMEDIATION LOG VERIFIED BY AI ORCHESTRATOR
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Autonomous Self-Healing Pipeline Loop */}
      <motion.div 
        className="space-y-6 pt-6"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-100px' }}
        variants={containerVariants}
      >
        <motion.div className="text-center max-w-xl mx-auto space-y-2" variants={itemVariants}>
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">The Autonomous Self-Healing Loop</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Continuous system telemetry analysis connecting logs, metrics, vector search databases, and automated playbook outputs.
          </p>
        </motion.div>

        {/* Pipeline Diagram */}
        <motion.div className="glass-card p-6 md:p-10 relative overflow-hidden" variants={itemVariants}>
          <div className="absolute top-[50%] left-0 w-full h-[2px] bg-[var(--border-color)] -translate-y-1/2 hidden md:block" />
          
          {/* Animated Glow Flow Dot */}
          <motion.div 
            className="absolute top-[50%] w-6 h-6 rounded-full bg-[var(--accent-banana)] blur-md -translate-y-1/2 hidden md:block"
            animate={{ left: ['5%', '95%'] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
          />

          <div className="grid grid-cols-2 md:grid-cols-5 gap-6 relative z-10">
            {[
              { step: '01', title: 'Data Scrape', desc: 'Prometheus metrics & stdout streams scraped every 5s.', icon: Server, color: 'var(--accent-cyan)' },
              { step: '02', title: 'Anomaly Detect', desc: 'SLA threshold breaches trigger immediate diagnosis.', icon: AlertTriangle, color: '#ef4444' },
              { step: '03', title: 'Retrieve (RAG)', desc: 'AI queries vector database for past runbooks.', icon: Database, color: 'var(--accent-purple)' },
              { step: '04', title: 'Apply Patch', desc: 'Playbooks execute code diffs or API actions.', icon: Zap, color: 'var(--accent-banana)' },
              { step: '05', title: 'Verify Status', desc: 'Telemetry checks confirm healthy service status.', icon: Shield, color: 'var(--accent-cyan)' },
            ].map((node, i) => {
              const Icon = node.icon;
              return (
                <div key={i} className="flex flex-col items-center text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center relative transition-transform hover:scale-110"
                       style={{ 
                         background: 'var(--card-bg)', 
                         border: `1.5px solid ${node.color}`,
                         boxShadow: `0 0 15px ${node.color}20`
                       }}>
                    <Icon size={18} style={{ color: node.color }} />
                    <span className="absolute -top-2 -right-2 text-[8px] font-mono px-1.5 py-0.5 rounded-full font-bold bg-black/80 border border-[var(--border-color)] text-[var(--text-secondary)]">
                      {node.step}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[var(--text-primary)]">{node.title}</h3>
                    <p className="text-[10px] text-[var(--text-muted)] leading-relaxed mt-1">{node.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>

      {/* Multiple Tools Extension - Modular Toolkit Grid */}
      <motion.div 
        className="space-y-6 pt-6"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-100px' }}
        variants={containerVariants}
      >
        <motion.div className="text-center max-w-xl mx-auto space-y-2" variants={itemVariants}>
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">The Autonomous SRE Toolkit</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Four core extensions connecting telemetry collection directly with recovery executions.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Vector RAG Neural Store */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 h-full flex flex-col justify-between space-y-4 hover:border-[var(--accent-banana)]/30 transition-all">
              <div className="flex items-center gap-3">
                <Database size={20} style={{ color: 'var(--accent-banana)' }} />
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Vector RAG Neural Store</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Diagnose faults using past execution logs.</p>
                </div>
              </div>
              
              {/* Live search simulation container */}
              <div className="bg-black/40 rounded-xl p-3.5 border border-[var(--border-color)] font-mono text-[10px] space-y-2">
                <div className="flex items-center gap-1.5 text-[var(--text-muted)] border-b border-white/5 pb-2">
                  <span className="text-[var(--accent-cyan)] font-bold">query:</span>
                  <span>"IndexError index out of range at router.py"</span>
                </div>
                <div className="flex justify-between items-center bg-[var(--accent-banana)]/5 border border-[var(--accent-banana)]/10 px-2 py-1.5 rounded-lg text-[var(--accent-banana)]">
                  <span>INC-9821.chunk_2</span>
                  <span>99.2% match</span>
                </div>
                <div className="flex justify-between items-center text-[var(--text-secondary)] px-2 py-1.5 rounded-lg">
                  <span>INC-4318.chunk_1</span>
                  <span>78.5% match</span>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Card 2: Code Diff Hotpatcher */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 h-full flex flex-col justify-between space-y-4 hover:border-[var(--accent-cyan)]/30 transition-all">
              <div className="flex items-center gap-3">
                <Zap size={20} style={{ color: 'var(--accent-cyan)' }} />
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Code Diff Hotpatcher</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Synthesize and deploy patches automatically.</p>
                </div>
              </div>
              
              {/* Code diff mock */}
              <div className="bg-black/40 rounded-xl p-3.5 border border-[var(--border-color)] font-mono text-[10px] space-y-1">
                <div className="text-[var(--text-muted)]"># router.py line 45</div>
                <div className="bg-red-500/10 text-red-400 px-2 py-0.5 rounded">- config_key = data['api_key']</div>
                <div className="bg-green-500/10 text-green-400 px-2 py-0.5 rounded">+ config_key = data.get('api_key', 'default_env')</div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Card 3: Scale Governor HUD */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 h-full flex flex-col justify-between space-y-4 hover:border-[var(--accent-purple)]/30 transition-all">
              <div className="flex items-center gap-3">
                <Cpu size={20} style={{ color: 'var(--accent-purple)' }} />
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Scale Governor HUD</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Control replication factors and thresholds.</p>
                </div>
              </div>
              
              {/* Scale meter indicator */}
              <div className="bg-black/40 rounded-xl p-3.5 border border-[var(--border-color)] space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-[var(--text-secondary)]">Active Replicas</span>
                  <span className="font-mono font-bold text-[var(--accent-purple)]">5 / 5 Instances</span>
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <div key={idx} className="flex-1 h-3 rounded-md bg-[var(--accent-purple)] shadow-lg shadow-purple-500/20" />
                  ))}
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Card 4: Real-time Telemetry Scrape */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 h-full flex flex-col justify-between space-y-4 hover:border-cyan-500/30 transition-all">
              <div className="flex items-center gap-3">
                <MemoryStick size={20} style={{ color: 'var(--accent-cyan)' }} />
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">Real-time Telemetry Scrape</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Scrapes host infrastructure streams.</p>
                </div>
              </div>
              
              {/* Telemetry charts miniature */}
              <div className="bg-black/40 rounded-xl p-1 border border-[var(--border-color)]">
                <LineChart 
                  data={cpuTrend.slice(-15)} 
                  color="var(--accent-cyan)" 
                  glowClass="chart-glow-cyan" 
                  label="System Load" 
                  height={75} 
                />
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </motion.div>
      </div> {/* closing for relative z-20 content wrapper */}
    </div>
  );
}
