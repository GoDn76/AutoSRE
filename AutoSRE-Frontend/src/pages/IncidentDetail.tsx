import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Brain, CheckCircle, XCircle, Cpu, MemoryStick, AlertTriangle, ShieldAlert, Database, Sparkles, Layers, ArrowRight } from 'lucide-react';
import { getIncidentDetail } from '../api/controlApi';
import { querySimilarity } from '../api/aiApi';
import type { IncidentDetailResponse, SimilarityInfluenceResponse } from '../types/api';
import GlassCard from '../components/glass/GlassCard';

export default function IncidentDetail() {
  const { incidentId } = useParams<{ incidentId: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<IncidentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [similarityResult, setSimilarityResult] = useState<SimilarityInfluenceResponse | null>(null);
  const [fetchingSimilarity, setFetchingSimilarity] = useState(false);

  useEffect(() => {
    if (!incidentId) return;
    setLoading(true);
    getIncidentDetail(incidentId)
      .then((data) => {
        setDetail(data);
        // Fetch similarity influence based on this incident
        setFetchingSimilarity(true);
        querySimilarity({
          service_id: data.serviceName,
          anomaly_type: data.aiDecision.decisionType,
          metrics_summary: `cpu: ${data.metricsSnapshot.cpu}, memory: ${data.metricsSnapshot.memory}`,
          logs_summary: data.logs ? data.logs.substring(0, 200) : '',
          stack_trace: data.stackTrace ? data.stackTrace.substring(0, 300) : '',
          base_confidence: data.aiDecision.confidence
        })
          .then(setSimilarityResult)
          .catch((err) => console.error('Failed to get similarity influence:', err))
          .finally(() => setFetchingSimilarity(false));
      })
      .catch((err) => console.error('Failed to get incident details:', err))
      .finally(() => setLoading(false));
  }, [incidentId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-glass h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
          <div className="skeleton-glass h-full" />
          <div className="skeleton-glass h-full" />
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <GlassCard className="p-12 text-center">
        <p className="text-[var(--text-secondary)]">Incident case folder not found.</p>
      </GlassCard>
    );
  }

  const isVerificationPassed = detail.executionResult.verification === 'PASSED' || detail.executionResult.verification === 'HEALED';

  // Explainable AI LangGraph flow nodes configuration
  const steps = [
    {
      id: 'doctor',
      name: 'Doctor Node',
      desc: 'Exception Parsing & Log Diagnosis',
      active: true,
      color: 'var(--accent-banana)',
      status: 'Diagnosed exception signature'
    },
    {
      id: 'router',
      name: 'Router Node',
      desc: 'Confidence & Decision Branching',
      active: true,
      color: 'var(--accent-cyan)',
      status: `Chosen ${detail.aiDecision.decisionType} path`
    },
    {
      id: 'surgeon',
      name: 'Surgeon Node',
      desc: 'Configuration & Code Repair Patching',
      active: detail.aiDecision.decisionType === 'CODE_FIX' || detail.aiDecision.decisionType === 'ROLLBACK',
      color: 'var(--accent-blue)',
      status: detail.aiDecision.decisionType === 'CODE_FIX' ? 'Drafting PR' : 'Skipped (Restart)'
    },
    {
      id: 'validator',
      name: 'Validator Node',
      desc: 'AST Syntax and Integrity Guardrails',
      active: detail.aiDecision.decisionType === 'CODE_FIX',
      color: '#10b981',
      status: detail.aiDecision.decisionType === 'CODE_FIX' ? 'AST verification' : 'Skipped'
    },
    {
      id: 'pr_creator',
      name: 'PR Creator Node',
      desc: 'Rolling Upgrades Deployment Orchestrator',
      active: detail.executionResult.executed,
      color: '#a855f7',
      status: detail.executionResult.executed ? 'Applied updates' : 'Awaiting approval'
    }
  ];

  return (
    <div className="fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/incidents')}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:text-[var(--accent-banana)]"
          style={{ color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div>
          <h1 className="text-2xl font-bold font-mono text-[var(--accent-cyan)]">
            INC-{detail.incidentId.substring(0, 8)}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Affected Service: <span className="font-semibold text-[var(--text-primary)]">{detail.serviceName}</span></p>
        </div>
      </div>

      {/* NEW: Explainable AI (XAI) LangGraph pipeline */}
      <GlassCard className="p-6">
        <h2 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2 text-[var(--text-secondary)]">
          <Layers size={14} className="text-[var(--accent-banana)]" /> Explainable AI (XAI) LangGraph Execution Flow
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center relative">
          {steps.map((step, idx) => {
            const Icon = idx === 0 ? Brain : idx === 1 ? Sparkles : idx === 2 ? Cpu : idx === 3 ? ShieldAlert : CheckCircle;
            return (
              <div key={step.id} className="relative flex flex-col items-center">
                <div
                  className="w-full p-4 rounded-xl border flex flex-col justify-between text-center min-h-[140px] transition-all relative"
                  style={{
                    backgroundColor: step.active ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255,255,255,0.01)',
                    borderColor: step.active ? step.color : 'var(--border-color)',
                    boxShadow: step.active ? `0 0 15px ${step.color}15` : 'none',
                    opacity: step.active ? 1 : 0.4
                  }}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center mb-2"
                      style={{
                        backgroundColor: step.active ? `${step.color}15` : 'rgba(255,255,255,0.05)',
                        color: step.active ? step.color : 'var(--text-muted)'
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <h3 className="text-xs font-bold text-[var(--text-primary)]">{step.name}</h3>
                    <p className="text-[9px] text-[var(--text-muted)] mt-1">{step.desc}</p>
                  </div>
                  <div className="mt-3">
                    <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border bg-white/5 border-white/5 text-[var(--text-secondary)]">
                      {step.status}
                    </span>
                  </div>
                </div>
                {idx < 4 && (
                  <div className="hidden md:block absolute -right-[15px] top-[40%] translate-y-[-50%] z-10 text-[var(--text-muted)]">
                    <ArrowRight size={18} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Forensic Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Columns (7): Stack Trace & Logs Viewer */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Stack Trace */}
          <GlassCard className="p-5 flex-1 flex flex-col min-h-[260px] bg-black/40 border border-red-500/10">
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2 text-red-400">
              <AlertTriangle size={14} /> Diagnostic Stack Trace
            </h2>
            <pre
              className="text-xs rounded-xl p-4 overflow-auto scrollbar-custom flex-1"
              style={{
                background: 'rgba(239, 68, 68, 0.02)',
                border: '1px solid rgba(239, 68, 68, 0.12)',
                color: '#fca5a5',
                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                maxHeight: 250,
                lineHeight: 1.7,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {detail.stackTrace || 'No stack trace reported.'}
            </pre>
          </GlassCard>

          {/* Telemetry Logs */}
          <GlassCard className="p-5 flex-1 flex flex-col min-h-[260px] bg-black/40 border border-white/5">
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-3 flex items-center gap-2 text-[var(--accent-cyan)]">
              <ShieldAlert size={14} /> Diagnostic Logs
            </h2>
            <pre
              className="text-xs rounded-xl p-4 overflow-auto scrollbar-custom flex-1"
              style={{
                background: 'rgba(255, 255, 255, 0.01)',
                border: '1px solid var(--border-color)',
                color: '#e2e8f0',
                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                maxHeight: 250,
                lineHeight: 1.7,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {detail.logs || 'No service telemetry logs recorded.'}
            </pre>
          </GlassCard>
        </div>

        {/* Right Columns (5): AI Decision & Verification */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* AI Decision details */}
          <GlassCard className="p-5" style={{ borderLeft: '3px solid var(--accent-banana)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2 text-[var(--text-secondary)]">
              <Brain size={14} /> AI Decision & Reasoning
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-[10px] text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Intervention Strategy</p>
                <span
                  className="text-xs font-bold px-3 py-1.5 rounded-lg"
                  style={{
                    background: 'rgba(180,255,50,0.08)',
                    color: 'var(--accent-banana)',
                    border: '1px solid rgba(180,255,50,0.15)',
                  }}
                >
                  {detail.aiDecision.decisionType}
                </span>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)] mb-2 uppercase tracking-wider font-semibold">Decision Confidence</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-[var(--border-color)] overflow-hidden">
                    <div
                      className="h-2 rounded-full progress-bar-glow animate-pulse"
                      style={{
                        width: `${detail.aiDecision.confidence * 100}%`,
                        background: 'linear-gradient(90deg, var(--accent-banana), var(--accent-cyan))',
                      }}
                    />
                  </div>
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                    {(detail.aiDecision.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Reasoning Explanation</p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-white/5 p-3.5 rounded-xl border border-white/5">
                  {detail.aiDecision.reasoning}
                </p>
              </div>
            </div>
          </GlassCard>

          {/* NEW: ChromaDB Vector Episodic Memory RAG influence */}
          <GlassCard className="p-5" style={{ borderLeft: '3px solid var(--accent-cyan)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2 text-[var(--text-secondary)]">
              <Database size={14} className="text-[var(--accent-cyan)]" /> ChromaDB Semantic Memory Influence
            </h2>
            {fetchingSimilarity ? (
              <div className="text-center py-6">
                <Database size={24} className="text-[var(--accent-cyan)] animate-spin mx-auto" />
                <p className="text-[10px] font-mono text-[var(--text-muted)] mt-1.5">Querying local ChromaDB episodic memory...</p>
              </div>
            ) : similarityResult ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-[10px] uppercase font-semibold text-[var(--text-secondary)] tracking-wider">
                  <span>Persistent Bias Adjusted</span>
                  <span className="font-mono text-[var(--accent-banana)]">
                    {((similarityResult.adjusted_confidence || detail.aiDecision.confidence) * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] italic leading-relaxed bg-white/5 p-3 rounded-xl border border-white/5">
                  "{similarityResult.decision_influence || 'Decision reinforced by past incidents.'}"
                </p>

                {similarityResult.similar_incidents && similarityResult.similar_incidents.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">Semantic Matches ({similarityResult.similar_count})</p>
                    {similarityResult.similar_incidents.slice(0, 2).map((inc, idx) => (
                      <div key={idx} className="p-3 bg-white/5 rounded-xl border border-white/5 font-mono text-xs space-y-1">
                        <div className="flex justify-between font-bold">
                          <span className="text-[var(--accent-cyan)]">INC-{inc.incident_id?.substring(0, 8) || 'MEM-HIST'}</span>
                          <span className="text-green-400">PASSED</span>
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          Remediation: {inc.decision_type || 'RESTART'} | Resolution Time: {inc.resolution_time_seconds || '12'}s
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] italic">No direct historical matches in vector database. Zero-shot repair applied.</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No memory influence data available.</p>
            )}
          </GlassCard>

          {/* Metrics Snapshot */}
          <GlassCard className="p-5" style={{ borderLeft: '3px solid var(--accent-cyan)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2 text-[var(--text-secondary)]">
              <Cpu size={14} /> Telemetry Scrape Snapshot
            </h2>
            <div className="space-y-4">
              {[
                { label: 'CPU Load', value: detail.metricsSnapshot.cpu, unit: '%', color: 'var(--accent-banana)', icon: <Cpu size={12} /> },
                { label: 'Memory RAM', value: detail.metricsSnapshot.memory, unit: ' MB', color: 'var(--accent-cyan)', icon: <MemoryStick size={12} /> },
                { label: 'Request Errors', value: detail.metricsSnapshot.errorRate, unit: ' errors/min', color: '#ef4444', icon: <AlertTriangle size={12} /> },
              ].map(({ label, value, unit, color, icon }) => (
                <div key={label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1 font-semibold uppercase tracking-wider">{icon} {label}</span>
                    <span className="text-xs font-bold font-mono" style={{ color }}>{value.toFixed(1)}{unit}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--border-color)]">
                    <div className="h-1.5 rounded-full" style={{ width: `${Math.min(value, 100)}%`, background: color }} />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Execution Result */}
          <GlassCard
            className="p-5"
            style={{ borderLeft: `3px solid ${isVerificationPassed ? '#10b981' : '#ef4444'}` }}
          >
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4 text-[var(--text-secondary)]">
              Orchestrator Execution Status
            </h2>
            <div className="flex flex-wrap gap-8">
              <div className="flex items-center gap-3">
                {detail.executionResult.executed
                  ? <CheckCircle size={20} className="text-green-500" />
                  : <XCircle size={20} className="text-red-500" />}
                <div>
                  <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Executed</p>
                  <p className="font-semibold text-xs text-[var(--text-primary)]">
                    {detail.executionResult.executed ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isVerificationPassed
                  ? <CheckCircle size={20} className="text-green-500" />
                  : <XCircle size={20} className="text-red-500" />}
                <div>
                  <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">Verification Status</p>
                  <p className="font-bold text-xs" style={{ color: isVerificationPassed ? '#10b981' : '#ef4444' }}>
                    {detail.executionResult.verification || 'PENDING'}
                  </p>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
