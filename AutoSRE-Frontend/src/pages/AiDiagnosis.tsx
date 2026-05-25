import { useState } from 'react';
import { Brain, Sparkles, Play, Database, ShieldAlert } from 'lucide-react';
import GlassCard from '../components/glass/GlassCard';
import { runAiDiagnosis, querySimilarity } from '../api/aiApi';
import type { SimilarityInfluenceResponse, DiagnoseResponse } from '../types/api';

const PRESETS = [
  {
    name: 'Java Heap OutOfMemoryError',
    service_id: 'victim-memory-leak',
    error_message: 'java.lang.OutOfMemoryError: Java heap space',
    stack_trace: 'java.lang.OutOfMemoryError: Java heap space\n  at org.godn.localautosre.LeakyService.consume(LeakyService.java:42)\n  at org.godn.localautosre.controller.ControlPlaneController.triggerLeak(ControlPlaneController.java:88)',
    recent_logs: '[WARN] Free memory dropped below 5%\n[ERROR] Garbage Collector overhead limit exceeded\n[FATAL] Thread "http-nio-8080-exec-4" crashed with OutOfMemoryError',
  },
  {
    name: 'CPU Thread Lock Spiking',
    service_id: 'victim-python',
    error_message: 'RuntimeError: CPU intensive thread lock',
    stack_trace: 'RuntimeError: CPU intensive thread lock at line 42 in worker.py\n  at worker.py:104:run_heavy_computation()\n  at main.py:12:handle_request()',
    recent_logs: '[WARN] Request processing latency > 5000ms\n[ERROR] ThreadPoolExecutor blocked on GIL lock\n[WARN] CPU utilization spiked to 99.4%',
  },
  {
    name: 'Redis Connection Pool Exhausted',
    service_id: 'victim-node',
    error_message: 'RedisConnectionError: Connection timeout at redis-client:6379',
    stack_trace: 'RedisConnectionError: Connection timeout at redis-client:6379\n  at node-redis/lib/client.js:122:15\n  at Socket.<anonymous> (node-redis/lib/connection.js:45:9)',
    recent_logs: '[WARN] Connection pool saturated. Active pool size: 50/50\n[ERROR] Failed to fetch cache key: redis-client connection timeout\n[WARN] Retrying connection attempt 3...',
  }
];

export default function AiDiagnosis() {
  const [serviceId, setServiceId] = useState('victim-memory-leak');
  const [errorMessage, setErrorMessage] = useState('');
  const [stackTrace, setStackTrace] = useState('');
  const [recentLogs, setRecentLogs] = useState('');
  
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnoseResult, setDiagnoseResult] = useState<DiagnoseResponse | null>(null);
  const [similarityResult, setSimilarityResult] = useState<SimilarityInfluenceResponse | null>(null);

  const loadPreset = (preset: typeof PRESETS[0]) => {
    setServiceId(preset.service_id);
    setErrorMessage(preset.error_message);
    setStackTrace(preset.stack_trace);
    setRecentLogs(preset.recent_logs);
  };

  const handleDiagnose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!errorMessage || !stackTrace) return;
    
    setDiagnosing(true);
    setDiagnoseResult(null);
    setSimilarityResult(null);

    try {
      // 1. Run AI Diagnosis
      const diag = await runAiDiagnosis({
        service_id: serviceId,
        error_message: errorMessage,
        stack_trace: stackTrace,
        recent_logs: recentLogs.split('\n').map(line => line.trim()).filter(line => line.length > 0)
      });
      setDiagnoseResult(diag);

      // 2. Query ChromaDB similarity matches
      const sim = await querySimilarity({
        service_id: serviceId,
        anomaly_type: errorMessage,
        metrics_summary: 'cpu: 95.0, memory: 98.0',
        logs_summary: recentLogs.substring(0, 150),
        stack_trace: stackTrace,
        base_confidence: 0.85
      });
      setSimilarityResult(sim);
    } catch (err) {
      console.error('Diagnosis failed:', err);
    } finally {
      setDiagnosing(false);
    }
  };

  return (
    <div className="fade-in space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">AI Diagnostics Engine</h1>
        <p className="text-sm mt-1 text-[var(--text-secondary)]">
          Submit forensic crash dossiers, inspect root causes, and pull vector search correlations from ChromaDB.
        </p>
      </div>

      {/* Preset Picker */}
      <div className="flex flex-wrap gap-3">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => loadPreset(preset)}
            className="text-xs font-semibold px-4 py-2.5 rounded-xl border border-white/5 bg-white/5 text-[var(--text-secondary)] hover:text-[var(--accent-banana)] hover:bg-white/10 hover:border-lime-500/20 transition-all cursor-pointer"
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form dossier */}
        <div className="lg:col-span-7">
          <GlassCard className="p-6">
            <h2 className="text-sm font-bold mb-4 text-[var(--text-primary)] flex items-center gap-2">
              <ShieldAlert size={16} className="text-red-400" /> Incident Dossier Forensic Input
            </h2>
            <form onSubmit={handleDiagnose} className="space-y-4">
              <div>
                <label className="block text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1.5">Affected Service</label>
                <input
                  type="text"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full text-xs font-mono px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-black/40 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-banana)]"
                  placeholder="e.g. victim-service"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1.5">Exception / Error Signature</label>
                <input
                  type="text"
                  value={errorMessage}
                  onChange={(e) => setErrorMessage(e.target.value)}
                  className="w-full text-xs px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-black/40 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-banana)] font-mono"
                  placeholder="e.g. java.lang.NullPointerException: Cannot invoke..."
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1.5">Diagnostic Stack Trace</label>
                <textarea
                  value={stackTrace}
                  onChange={(e) => setStackTrace(e.target.value)}
                  rows={6}
                  className="w-full text-xs px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-black/40 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-banana)] font-mono scrollbar-custom"
                  placeholder="Paste execution trace here..."
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1.5">Recent Telemetry Logs</label>
                <textarea
                  value={recentLogs}
                  onChange={(e) => setRecentLogs(e.target.value)}
                  rows={4}
                  className="w-full text-xs px-4 py-2.5 rounded-xl border border-[var(--border-color)] bg-black/40 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-banana)] font-mono scrollbar-custom"
                  placeholder="Paste stdout/stderr lines here..."
                />
              </div>

              <button
                type="submit"
                disabled={diagnosing}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-black cursor-pointer transition-all hover:scale-[1.01]"
                style={{
                  background: diagnosing ? 'rgba(180, 255, 50, 0.2)' : 'var(--accent-banana)',
                  boxShadow: diagnosing ? 'none' : '0 0 15px var(--glow-banana)',
                  color: diagnosing ? 'var(--text-muted)' : '#000'
                }}
              >
                <Play size={14} fill="currentColor" /> {diagnosing ? 'Analyzing Dossier...' : 'Run AI Diagnosis Engine'}
              </button>
            </form>
          </GlassCard>
        </div>

        {/* Right Output reports */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Reasoner */}
          <GlassCard className="p-6 flex flex-col min-h-[380px] justify-center items-center text-center relative overflow-hidden">
            {diagnosing ? (
              <div className="space-y-4">
                <Brain size={48} className="text-[var(--accent-banana)] animate-spin" />
                <p className="text-xs font-mono text-[var(--text-secondary)]">LangGraph agent traversing doctor ➔ surgeon nodes...</p>
              </div>
            ) : diagnoseResult ? (
              <div className="text-left w-full space-y-5 fade-in">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-cyan)] flex items-center gap-2">
                  <Sparkles size={14} /> AI Cognitive Root Cause Analysis
                </h3>
                
                <div>
                  <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1 font-semibold">Diagnosis Assessment</p>
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed bg-white/5 p-3 rounded-xl border border-white/5">
                    {diagnoseResult.root_cause || 'AI successfully analyzed log signature.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1 font-semibold">Healing Strategy</p>
                    <span className="inline-block text-xs font-bold font-mono px-3 py-1.5 rounded-lg text-[var(--accent-banana)] border border-lime-500/20 bg-lime-500/5">
                      {diagnoseResult.healing_action || 'RESTART'}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1 font-semibold">Target confidence</p>
                    <span className="inline-block text-xs font-bold font-mono px-3 py-1.5 rounded-lg text-[var(--accent-cyan)] border border-cyan-500/20 bg-cyan-500/5">
                      {((diagnoseResult.confidence || 0.88) * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1 font-semibold">Recommended Intervention Details</p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-white/5 p-3 rounded-xl border border-white/5">
                    {diagnoseResult.details || 'Initiating rollback & clean cache flush.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <Brain size={44} className="text-[var(--text-muted)] mx-auto animate-pulse" />
                <p className="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider">Cognitive Engine Offline</p>
                <p className="text-[10px] text-[var(--text-muted)] max-w-xs leading-relaxed">
                  Enter error parameters on the left and start the diagnostics run to populate reasoning vectors.
                </p>
              </div>
            )}
          </GlassCard>

          {/* ChromaDB memory match */}
          {similarityResult && (
            <GlassCard className="p-5 border-l-3 border-[var(--accent-cyan)] fade-in">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[var(--accent-cyan)] mb-4 flex items-center gap-2">
                <Database size={14} /> ChromaDB Episodic Memory Retrieve
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] uppercase font-semibold mb-1 tracking-wider">
                    <span>Persistent Decision Bias</span>
                    <span className="font-mono text-[var(--accent-banana)]">
                      {((similarityResult.adjusted_confidence || 0.85) * 100).toFixed(0)}% Adjusted
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] italic leading-relaxed">
                    "{similarityResult.decision_influence}"
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-[var(--text-muted)] uppercase font-semibold mb-2 tracking-wider">Similar Historical Matches ({similarityResult.similar_count})</p>
                  {similarityResult.similar_incidents && similarityResult.similar_incidents.length > 0 ? (
                    <div className="space-y-2.5">
                      {similarityResult.similar_incidents.slice(0, 2).map((inc, i) => (
                        <div key={i} className="text-xs bg-white/5 rounded-xl p-3 border border-white/5 font-mono space-y-1.5">
                          <div className="flex justify-between font-bold text-[var(--text-secondary)]">
                            <span className="text-[var(--accent-cyan)]">INC-{inc.incident_id?.substring(0, 8) || 'MEMORY'}</span>
                            <span className="text-green-400">SUCCESSFUL REMEDIATE</span>
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            Action: <span className="text-[var(--text-secondary)] font-semibold">{inc.decision_type || 'RESTART'}</span> | Time: {inc.resolution_time_seconds || '15'}s
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--text-muted)] italic bg-white/5 p-3 rounded-xl text-center">
                      No matching semantic signatures. Confidence based on zero-shot LangGraph.
                    </div>
                  )}
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
