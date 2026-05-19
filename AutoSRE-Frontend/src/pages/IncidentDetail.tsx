import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Brain, CheckCircle, XCircle, Cpu, MemoryStick, AlertTriangle, ShieldAlert } from 'lucide-react';
import { getIncidentDetail } from '../api/controlApi';
import type { IncidentDetailResponse } from '../types/api';
import GlassCard from '../components/glass/GlassCard';

export default function IncidentDetail() {
  const { incidentId } = useParams<{ incidentId: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<IncidentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!incidentId) return;
    getIncidentDetail(incidentId)
      .then(setDetail)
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

  return (
    <div className="fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/incidents')}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:text-[var(--accent-purple)]"
          style={{ color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div>
          <h1 className="text-2xl font-bold font-mono text-[var(--accent-purple)]">
            INC-{detail.incidentId.substring(0, 8)}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Affected Service: <span className="font-semibold text-[var(--text-primary)]">{detail.serviceName}</span></p>
        </div>
      </div>

      {/* Forensic Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Pane: Stack Trace & Logs Viewer */}
        <div className="flex flex-col gap-6">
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

        {/* Right Pane: AI Decision & Verification */}
        <div className="flex flex-col gap-6">
          {/* AI Decision details */}
          <GlassCard className="p-5" style={{ borderLeft: '3px solid var(--accent-purple)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2 text-[var(--text-secondary)]">
              <Brain size={14} /> AI Decision & Reasoning
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-[10px] text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Intervention Strategy</p>
                <span
                  className="text-xs font-bold px-3 py-1.5 rounded-lg"
                  style={{
                    background: 'rgba(124,58,237,0.12)',
                    color: 'var(--accent-purple)',
                    border: '1px solid rgba(124,58,237,0.2)',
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
                        background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-cyan))',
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

          {/* Metrics Snapshot */}
          <GlassCard className="p-5" style={{ borderLeft: '3px solid var(--accent-cyan)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4 flex items-center gap-2 text-[var(--text-secondary)]">
              <Cpu size={14} /> Telemetry Scrape Snapshot
            </h2>
            <div className="space-y-4">
              {[
                { label: 'CPU Load', value: detail.metricsSnapshot.cpu, unit: '%', color: 'var(--accent-purple)', icon: <Cpu size={12} /> },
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
