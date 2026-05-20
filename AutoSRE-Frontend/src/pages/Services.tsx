import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Play, ArrowUpRight, HelpCircle, Trash2 } from 'lucide-react';
import { getServices, triggerManualHeal, deregisterService } from '../api/controlApi';
import type { ServiceListResponse } from '../types/api';
import GlassCard from '../components/glass/GlassCard';

export default function Services() {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceListResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [healingService, setHealingService] = useState<string | null>(null);
  const [confirmDeleteService, setConfirmDeleteService] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getServices();
      setServices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to refresh services:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 10000); // 10s debounced refresh interval
    return () => clearInterval(id);
  }, [refresh]);

  const handleManualHeal = useCallback(async (serviceName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHealingService(serviceName);
    try {
      await triggerManualHeal(serviceName);
      alert(`Manual healing triggered successfully for ${serviceName}. SRE agent is diagnosing...`);
      refresh();
    } catch (err: any) {
      alert(`Healing trigger failed: ${err.message || err}`);
    } finally {
      setHealingService(null);
    }
  }, [refresh]);

  const handleDeregister = useCallback(async (serviceName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deregisterService(serviceName);
      alert(`Service ${serviceName} deregistered successfully.`);
      setConfirmDeleteService(null);
      refresh();
    } catch (err: any) {
      alert(`Failed to deregister service: ${err.message || err}`);
    }
  }, [refresh]);

  return (
    <div className="fade-in space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Victim Services</h1>
          <p className="text-sm mt-1 text-[var(--text-secondary)]">
            Active microservices monitored via HTTP SD and system-level Prometheus metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs px-3 py-1.5 rounded-full font-bold bg-green-500/10 text-green-500 border border-green-500/20">
            {services.filter((s) => s.status === 'RUNNING').length} Online
          </span>
          <button
            onClick={refresh}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} />
            Scan Services
          </button>
        </div>
      </div>

      {/* Services Table Redesigned using strict CSS Grid */}
      <GlassCard className="overflow-hidden p-0">
        <div className="min-w-[800px]">
          {/* Table Header using Grid */}
          <div
            className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_1fr] border-b border-[var(--border-color)] text-[var(--text-muted)] uppercase tracking-wider font-bold text-xs py-4 px-6 items-center"
            style={{ background: 'rgba(255, 255, 255, 0.01)' }}
          >
            <div>Service</div>
            <div>Status</div>
            <div>CPU</div>
            <div>Memory</div>
            <div>Replicas</div>
            <div>Last Incident</div>
            <div className="text-right">Action</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-[var(--border-color)]">
            {loading && services.length === 0 ? (
              <div className="py-8 px-6 space-y-3">
                <div className="skeleton-glass h-10 w-full" />
                <div className="skeleton-glass h-10 w-full" />
                <div className="skeleton-glass h-10 w-full" />
              </div>
            ) : services.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <HelpCircle size={28} className="mx-auto text-[var(--text-muted)] mb-2" />
                <p className="font-bold text-[var(--text-primary)]">No registered services detected</p>
                <p className="text-[var(--text-muted)] mt-1">Please register a service to start monitoring.</p>
              </div>
            ) : (
              services.map((svc) => {
                const isRunning = svc.status === 'RUNNING';
                return (
                  <div
                    key={svc.serviceName}
                    onClick={() => navigate(`/services/${svc.serviceName}`)}
                    className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_1fr] hover:bg-[var(--row-hover)] transition-colors cursor-pointer py-4.5 px-6 items-center text-xs text-[var(--text-secondary)]"
                  >
                    {/* Column 1: Service Name */}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[var(--text-primary)] text-sm">
                          {svc.serviceName}
                        </span>
                        <ArrowUpRight size={12} className="text-[var(--text-muted)]" />
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-mono truncate max-w-[200px]">
                        {svc.metricsUrl}
                      </span>
                    </div>

                    {/* Column 2: Status Badge */}
                    <div>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                        style={{
                          background: isRunning ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                          color: isRunning ? '#10b981' : '#ef4444',
                          border: `1px solid ${isRunning ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                        }}
                      >
                        {svc.status}
                      </span>
                    </div>

                    {/* Column 3: CPU Usage */}
                    <div className="font-semibold text-[var(--text-primary)]">
                      {svc.cpuUsage.toFixed(2)}%
                    </div>

                    {/* Column 4: Memory Usage */}
                    <div className="font-semibold text-[var(--text-primary)]">
                      {svc.memoryUsage.toFixed(1)} MB
                    </div>

                    {/* Column 5: Replicas */}
                    <div className="text-[var(--text-primary)] font-medium">
                      {svc.replicas}
                    </div>

                     {/* Column 6: Last Incident ID */}
                    <div className="font-mono text-[var(--accent-cyan)] truncate pr-2">
                      {svc.lastIncidentId || 'N/A'}
                    </div>

                    {/* Column 7: Action */}
                    <div className="text-right flex items-center justify-end gap-2">
                      {confirmDeleteService === svc.serviceName ? (
                        <div className="flex items-center gap-1.5 animate-pulse">
                          <button
                            onClick={(e) => handleDeregister(svc.serviceName, e)}
                            className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-bold text-[10px] uppercase tracking-wider transition-all"
                            style={{ cursor: 'pointer' }}
                          >
                            Del?
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteService(null);
                            }}
                            className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 font-bold text-[10px] uppercase tracking-wider transition-all"
                            style={{ cursor: 'pointer' }}
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={(e) => handleManualHeal(svc.serviceName, e)}
                            disabled={healingService === svc.serviceName}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all disabled:opacity-50"
                            style={{
                              background: 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
                              color: '#0a0f0a',
                              cursor: 'pointer',
                              boxShadow: '0 0 10px var(--glow-banana)',
                            }}
                          >
                            <Play size={10} />
                            {healingService === svc.serviceName ? 'Healing...' : 'Manual Heal'}
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteService(svc.serviceName);
                            }}
                            className="inline-flex items-center justify-center p-2 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors border border-transparent hover:border-red-500/20"
                            style={{ cursor: 'pointer' }}
                            title="Deregister Service"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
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
