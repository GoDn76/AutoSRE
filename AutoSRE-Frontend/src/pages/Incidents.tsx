import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, ChevronRight, HelpCircle } from 'lucide-react';
import { getIncidents } from '../api/controlApi';
import type { IncidentResponse, DecisionType } from '../types/api';
import GlassCard from '../components/glass/GlassCard';

const decisionColors: Record<DecisionType, { bg: string; text: string; border: string }> = {
  CODE_FIX: { bg: 'rgba(0,229,204,0.06)', text: 'var(--accent-cyan)', border: 'rgba(0,229,204,0.2)' },
  RESTART: { bg: 'rgba(180,255,50,0.06)', text: 'var(--accent-banana)', border: 'rgba(180,255,50,0.2)' },
  SCALE: { bg: 'rgba(56,189,248,0.06)', text: 'var(--accent-blue)', border: 'rgba(56,189,248,0.2)' },
  ROLLBACK: { bg: 'rgba(239,68,68,0.06)', text: '#ef4444', border: 'rgba(239,68,68,0.2)' },
  RATE_LIMIT: { bg: 'rgba(245,158,11,0.06)', text: '#f59e0b', border: 'rgba(245,158,11,0.2)' },
  NO_ACTION: { bg: 'rgba(255,255,255,0.03)', text: 'var(--text-secondary)', border: 'var(--border-color)' },
};

export default function Incidents() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterService, setFilterService] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const refresh = useCallback(async () => {
    try {
      const data = await getIncidents({
        serviceId: filterService || undefined,
        status: filterStatus || undefined,
      });
      setIncidents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to get incidents:', err);
    } finally {
      setLoading(false);
    }
  }, [filterService, filterStatus]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="fade-in space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Incidents Case Logs</h1>
          <p className="text-sm mt-1 text-[var(--text-secondary)]">
            All detected service failures and AI healing interventions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Filter size={14} className="text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Filter service..."
            value={filterService}
            onChange={(e) => setFilterService(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs outline-none"
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              width: 160,
            }}
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs outline-none"
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="" style={{ background: 'var(--bg-page)' }}>All Status</option>
            <option value="HEALED" style={{ background: 'var(--bg-page)' }}>HEALED</option>
            <option value="FAILED" style={{ background: 'var(--bg-page)' }}>FAILED</option>
            <option value="IN_PROGRESS" style={{ background: 'var(--bg-page)' }}>IN_PROGRESS</option>
          </select>
        </div>
      </div>

      {/* Grid aligned table */}
      <GlassCard className="overflow-hidden p-0">
        <div className="min-w-[800px]">
          {/* Table Header using CSS Grid */}
          <div
            className="grid grid-cols-[1.5fr_1.5fr_1.5fr_1fr_2.5fr_2fr_30px] border-b border-[var(--border-color)] text-[var(--text-muted)] uppercase tracking-wider font-bold text-xs py-4 px-6 items-center"
            style={{ background: 'rgba(255, 255, 255, 0.01)' }}
          >
            <div>Incident ID</div>
            <div>Service</div>
            <div>Decision</div>
            <div>Status</div>
            <div>Confidence</div>
            <div>Time</div>
            <div />
          </div>

          {/* Table Body */}
          <div className="divide-y divide-[var(--border-color)]">
            {loading && incidents.length === 0 ? (
              <div className="py-8 px-6 space-y-3">
                <div className="skeleton-glass h-10 w-full" />
                <div className="skeleton-glass h-10 w-full" />
                <div className="skeleton-glass h-10 w-full" />
              </div>
            ) : incidents.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <HelpCircle size={28} className="mx-auto text-[var(--text-muted)] mb-2" />
                <p className="font-bold text-[var(--text-primary)]">No incidents matching filters</p>
                <p className="text-[var(--text-muted)] mt-1">System is healthy.</p>
              </div>
            ) : (
              incidents.map((inc) => {
                const dc = decisionColors[inc.decisionType] ?? decisionColors.NO_ACTION;
                const isHealed = inc.status === 'HEALED';
                const isFailed = inc.status === 'FAILED';

                return (
                  <div
                    key={inc.incidentId}
                    onClick={() => navigate(`/incidents/${inc.incidentId}`)}
                    className="grid grid-cols-[1.5fr_1.5fr_1.5fr_1fr_2.5fr_2fr_30px] hover:bg-[var(--row-hover)] transition-colors cursor-pointer py-4 px-6 items-center text-xs text-[var(--text-secondary)]"
                  >
                    {/* Column 1: ID */}
                    <div className="font-mono font-bold text-[var(--accent-cyan)]">
                      INC-{inc.incidentId.substring(0, 8)}
                    </div>

                    {/* Column 2: Service */}
                    <div className="font-semibold text-[var(--text-primary)]">
                      {inc.serviceName}
                    </div>

                    {/* Column 3: Decision */}
                    <div>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                        style={{ background: dc.bg, color: dc.text, border: `1px solid ${dc.border}` }}
                      >
                        {inc.decisionType}
                      </span>
                    </div>

                    {/* Column 4: Status */}
                    <div>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                        style={{
                          background: isHealed ? 'rgba(0,229,204,0.08)' : isFailed ? 'rgba(239,68,68,0.08)' : 'rgba(180,255,50,0.08)',
                          color: isHealed ? 'var(--accent-cyan)' : isFailed ? '#ef4444' : 'var(--accent-banana)',
                          border: `1px solid ${isHealed ? 'rgba(0,229,204,0.15)' : isFailed ? 'rgba(239,68,68,0.15)' : 'rgba(180,255,50,0.15)'}`,
                        }}
                      >
                        {inc.status}
                      </span>
                    </div>

                    {/* Column 5: Confidence Glow Progress Bar */}
                    <div className="pr-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-[var(--border-color)] overflow-hidden relative">
                          <div
                            className="h-2 rounded-full progress-bar-glow animate-pulse"
                            style={{
                              width: `${inc.confidence * 100}%`,
                              background: 'linear-gradient(90deg, var(--accent-banana), var(--accent-cyan))',
                            }}
                          />
                        </div>
                        <span className="font-mono text-[var(--text-primary)] font-bold text-[10px]">
                          {(inc.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    {/* Column 6: Timestamp */}
                    <div className="text-[var(--text-muted)] font-mono">
                      {new Date(inc.timestamp).toLocaleString()}
                    </div>

                    {/* Column 7: Arrow Chevron */}
                    <div>
                      <ChevronRight size={14} className="text-[var(--text-muted)]" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
