import { useEffect, useState } from 'react';
import { Brain, ChevronDown, ChevronUp } from 'lucide-react';
import { getAiDecisions } from '../api/controlApi';
import type { AiDecisionAuditResponse, DecisionType } from '../types/api';

const decisionColors: Record<DecisionType, string> = {
  CODE_FIX: '#a855f7', RESTART: '#06b6d4', SCALE: '#f59e0b',
  ROLLBACK: '#ef4444', RATE_LIMIT: '#10b981', NO_ACTION: '#94a3b8',
};

export default function AIDecisions() {
  const [decisions, setDecisions] = useState<AiDecisionAuditResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    getAiDecisions().then(d => setDecisions(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }, []);

  return (
    <div className="fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: '#f1f5f9' }}>AI Decisions</h1>
        <p className="text-sm mt-1" style={{ color: '#475569' }}>Audit log of all AI healing decisions from the Intelligence Plane</p>
      </div>

      <div className="glass-card overflow-hidden">
        <div
          className="grid text-xs font-semibold uppercase tracking-widest px-5 py-3"
          style={{ gridTemplateColumns: '180px 140px 160px 1fr 32px', color: '#475569', borderBottom: '1px solid #2a2f3d', background: 'rgba(15,17,23,0.5)' }}
        >
          <span>Incident ID</span><span>Decision</span><span>Confidence</span><span>Reasoning</span><span />
        </div>

        {loading ? (
          <div className="px-5 py-4 space-y-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-10 w-full" />)}</div>
        ) : decisions.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Brain size={28} style={{ color: '#2a2f3d', margin: '0 auto 8px' }} />
            <p className="text-sm" style={{ color: '#475569' }}>No AI decisions logged yet</p>
          </div>
        ) : decisions.map((d, idx) => {
          const color = decisionColors[d.decisionType] ?? '#94a3b8';
          const isExp = expanded === d.incidentId;
          return (
            <div key={d.incidentId} style={{ borderBottom: idx < decisions.length - 1 ? '1px solid #1e2436' : 'none' }}>
              <div
                className="grid items-center px-5 py-3 cursor-pointer transition-colors"
                style={{ gridTemplateColumns: '180px 140px 160px 1fr 32px' }}
                onClick={() => setExpanded(isExp ? null : d.incidentId)}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.05)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <span className="text-xs font-mono font-bold" style={{ color: '#a855f7' }}>{d.incidentId}</span>
                <span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}>
                    {d.decisionType}
                  </span>
                </span>
                <span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 rounded-full" style={{ background: '#2a2f3d' }}>
                      <div className="h-1.5 rounded-full" style={{ width: `${d.confidence * 100}%`, background: '#10b981' }} />
                    </div>
                    <span className="text-xs" style={{ color: '#10b981' }}>{(d.confidence * 100).toFixed(0)}%</span>
                  </div>
                </span>
                <span className="text-xs truncate" style={{ color: '#475569' }}>{d.reasoning}</span>
                {isExp ? <ChevronUp size={14} style={{ color: '#475569' }} /> : <ChevronDown size={14} style={{ color: '#475569' }} />}
              </div>
              {isExp && (
                <div className="px-5 pb-4">
                  <div className="rounded-lg p-4 text-sm" style={{ background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.2)', color: '#94a3b8', lineHeight: 1.7 }}>
                    {d.reasoning}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
