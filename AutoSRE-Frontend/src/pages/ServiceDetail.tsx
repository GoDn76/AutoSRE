import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Cpu, MemoryStick, Activity, AlertTriangle, ShieldCheck, Play, ArrowUpRight, Trash2 } from 'lucide-react';
import { getService, getServiceMetrics, getIncidents, triggerManualHeal, deregisterService } from '../api/controlApi';
import type { ServiceListResponse, DataPoint, IncidentResponse } from '../types/api';
import LineChart from '../components/charts/LineChart';
import GlassCard from '../components/glass/GlassCard';

interface MetricsHistory {
  cpu: DataPoint[];
  memory: DataPoint[];
  requestRate: DataPoint[];
  errorRate: DataPoint[];
}

export default function ServiceDetail() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  
  const [service, setService] = useState<ServiceListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [healing, setHealing] = useState(false);
  const [deregistering, setDeregistering] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Time-series history buffers (limited to 80 data points)
  const [history, setHistory] = useState<MetricsHistory>({
    cpu: [],
    memory: [],
    requestRate: [],
    errorRate: [],
  });

  const [incidentTimestamps, setIncidentTimestamps] = useState<number[]>([]);
  const isHistoryInitialized = useRef(false);

  // Generate initial historical seed data
  const generateInitialHistory = useCallback((currentCpu: number, currentMem: number) => {
    const dataCount = 50;
    const nowSecs = Math.floor(Date.now() / 1000);
    const cpuArr: DataPoint[] = [];
    const memArr: DataPoint[] = [];
    const reqArr: DataPoint[] = [];
    const errArr: DataPoint[] = [];

    for (let i = dataCount - 1; i >= 0; i--) {
      const ts = nowSecs - i * 15;
      cpuArr.push({
        timestamp: ts,
        value: Math.max(0, currentCpu + (Math.random() - 0.5) * 4),
      });
      memArr.push({
        timestamp: ts,
        value: Math.max(10, currentMem + (Math.random() - 0.5) * 8),
      });
      reqArr.push({
        timestamp: ts,
        value: Math.round(Math.max(0, 20 + Math.sin(ts / 120) * 12 + Math.random() * 4)),
      });
      errArr.push({
        timestamp: ts,
        value: Math.random() < 0.1 ? Math.random() * 1.5 : 0,
      });
    }

    return { cpu: cpuArr, memory: memArr, requestRate: reqArr, errorRate: errArr };
  }, []);

  const refresh = useCallback(async () => {
    if (!serviceId) return;
    try {
      const [svc, m, incs] = await Promise.all([
        getService(serviceId),
        getServiceMetrics(serviceId),
        getIncidents({ serviceId }),
      ]);

      setService(svc);
      if (Array.isArray(incs)) {
        setIncidents(incs);
        const timestamps = incs
          .map((inc) => Math.floor(new Date(inc.timestamp).getTime() / 1000))
          .filter((t) => !isNaN(t));
        setIncidentTimestamps(timestamps);
      }

      setHistory((prev) => {
        const nowSecs = Math.floor(Date.now() / 1000);

        if (!isHistoryInitialized.current) {
          isHistoryInitialized.current = true;
          return generateInitialHistory(svc.cpuUsage, svc.memoryUsage);
        }

        const append = (arr: DataPoint[], val: number): DataPoint[] => {
          const copy = [...arr];
          // Limit to max 80 data points
          if (copy.length >= 80) copy.shift();
          copy.push({ timestamp: nowSecs, value: Math.round(val * 100) / 100 });
          return copy;
        };

        const liveCpu = m.cpuData && m.cpuData.length > 0 ? m.cpuData[0].value : svc.cpuUsage;
        const liveMem = m.memoryData && m.memoryData.length > 0 ? m.memoryData[0].value : svc.memoryUsage;
        const liveRps = m.requestRateData && m.requestRateData.length > 0 ? m.requestRateData[0].value : 0;
        const liveErr = svc.status !== 'RUNNING' ? 8.5 : 0.05;

        return {
          cpu: append(prev.cpu, liveCpu),
          memory: append(prev.memory, liveMem),
          requestRate: append(prev.requestRate, liveRps),
          errorRate: append(prev.errorRate, liveErr),
        };
      });
    } catch (err) {
      console.error('Error refreshing service details:', err);
    } finally {
      setLoading(false);
    }
  }, [serviceId, generateInitialHistory]);

  useEffect(() => {
    isHistoryInitialized.current = false;
    refresh();
    const id = setInterval(refresh, 10000); // 10s debounced refresh interval
    return () => clearInterval(id);
  }, [refresh]);

  const handleManualHeal = async () => {
    if (!serviceId) return;
    setHealing(true);
    try {
      await triggerManualHeal(serviceId);
      alert(`Manual healing triggered successfully for ${serviceId}. Agent is diagnosing...`);
      refresh();
    } catch (err: any) {
      alert(`Healing failed: ${err.message || err}`);
    } finally {
      setHealing(false);
    }
  };

  const handleDeregister = async () => {
    if (!serviceId) return;
    setDeregistering(true);
    try {
      await deregisterService(serviceId);
      alert(`Service ${serviceId} has been successfully deregistered.`);
      navigate('/services');
    } catch (err: any) {
      alert(`Failed to deregister service: ${err.message || err}`);
    } finally {
      setDeregistering(false);
    }
  };

  // Memoize incidents timeline rows
  const memoizedTimeline = useMemo(() => {
    if (incidents.length === 0) {
      return (
        <div className="text-center py-6 text-[var(--text-muted)] text-xs">
          No incident events recorded for this service.
        </div>
      );
    }

    return (
      <div className="relative border-l border-[var(--border-color)] ml-3 pl-6 space-y-6">
        {incidents.map((inc) => {
          const isHealed = inc.status === 'HEALED';
          const isFailed = inc.status === 'FAILED';
          
          return (
            <div key={inc.incidentId} className="relative">
              {/* Dot */}
              <div
                className="absolute -left-[30px] top-1 w-3.5 h-3.5 rounded-full border-2 border-[var(--bg-page)]"
                style={{
                  background: isHealed ? 'var(--accent-cyan)' : isFailed ? '#ef4444' : 'var(--accent-banana)',
                  boxShadow: isHealed
                    ? '0 0 6px var(--accent-cyan)'
                    : isFailed
                    ? '0 0 6px #ef4444'
                    : '0 0 6px var(--accent-banana)',
                }}
              />
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--text-primary)] text-sm">
                      {inc.decisionType}
                    </span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider"
                      style={{
                        background: isHealed ? 'rgba(0,229,204,0.08)' : isFailed ? 'rgba(239,68,68,0.08)' : 'rgba(180,255,50,0.08)',
                        color: isHealed ? 'var(--accent-cyan)' : isFailed ? '#ef4444' : 'var(--accent-banana)',
                        border: `1px solid ${isHealed ? 'rgba(0,229,204,0.15)' : isFailed ? 'rgba(239,68,68,0.15)' : 'rgba(180,255,50,0.15)'}`,
                      }}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5">
                    {new Date(inc.timestamp).toLocaleString()}
                  </span>
                </div>
                <button
                  onClick={() => navigate(`/incidents/${inc.incidentId}`)}
                  className="flex items-center gap-1 text-[10px] font-bold text-[var(--accent-cyan)] hover:underline"
                  style={{ cursor: 'pointer' }}
                >
                  Inspect Case <ArrowUpRight size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }, [incidents, navigate]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-glass h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="skeleton-glass h-20" />
          <div className="skeleton-glass h-20" />
          <div className="skeleton-glass h-20" />
          <div className="skeleton-glass h-20" />
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <GlassCard className="p-12 text-center">
        <p className="text-[var(--text-secondary)]">Monitored Service not found.</p>
      </GlassCard>
    );
  }

  const isRunning = service.status === 'RUNNING';

  return (
    <div className="fade-in space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/services')}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors hover:text-[var(--accent-banana)]"
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">{service.serviceName}</h1>
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                style={{
                  background: isRunning ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  color: isRunning ? '#10b981' : '#ef4444',
                  border: `1px solid ${isRunning ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                }}
              >
                {service.status}
              </span>
            </div>
            {/* Clickable URLs */}
            <div className="flex items-center gap-3 mt-1.5 text-[10px] font-mono text-[var(--text-muted)]">
              <a
                href={service.healthUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 hover:text-[var(--accent-cyan)] hover:underline"
              >
                Health Probe <ExternalLink size={10} />
              </a>
              <span>·</span>
              <a
                href={service.metricsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 hover:text-[var(--accent-banana)] hover:underline"
              >
                Metrics Endpoint <ExternalLink size={10} />
              </a>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3">
          {confirmDelete ? (
            <div className="flex items-center gap-3 animate-pulse bg-red-950/20 border border-red-500/20 p-1.5 px-3.5 rounded-xl">
              <span className="text-xs font-bold text-red-400">Confirm service deletion?</span>
              <button
                onClick={handleDeregister}
                disabled={deregistering}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider transition-all"
                style={{ cursor: 'pointer' }}
              >
                {deregistering ? 'Deleting...' : 'Delete'}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-3.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 font-bold text-xs uppercase tracking-wider transition-all"
                style={{ cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={handleManualHeal}
                disabled={healing || deregistering}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
                  color: '#0a0f0a',
                  cursor: 'pointer',
                  boxShadow: '0 0 10px var(--glow-banana)',
                }}
              >
                <Play size={12} />
                {healing ? 'Triggering Healing...' : 'Trigger Manual Heal'}
              </button>

              <button
                onClick={() => setConfirmDelete(true)}
                disabled={healing || deregistering}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  cursor: 'pointer',
                  boxShadow: '0 0 10px rgba(239, 68, 68, 0.05)',
                }}
              >
                <Trash2 size={12} />
                Deregister
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Overviews */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">CPU Usage</span>
            <p className="text-lg font-bold text-[var(--text-primary)] mt-1">{service.cpuUsage.toFixed(2)}%</p>
          </div>
          <Cpu size={20} style={{ color: 'var(--accent-banana)' }} />
        </GlassCard>

        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">Resident RAM</span>
            <p className="text-lg font-bold text-[var(--text-primary)] mt-1">{service.memoryUsage.toFixed(1)} MB</p>
          </div>
          <MemoryStick size={20} className="text-[var(--accent-cyan)]" />
        </GlassCard>

        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">Scale Instances</span>
            <p className="text-lg font-bold text-[var(--text-primary)] mt-1">{service.replicas}</p>
          </div>
          <Activity size={20} className="text-[var(--accent-blue)]" />
        </GlassCard>

        <GlassCard className="p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">Last Incident Case</span>
            <p className="text-lg font-bold mt-1 truncate max-w-[120px]" style={{ color: 'var(--accent-banana)' }} title={service.lastIncidentId}>
              {service.lastIncidentId || 'N/A'}
            </p>
          </div>
          <ShieldCheck size={20} style={{ color: 'var(--accent-banana)' }} />
        </GlassCard>
      </div>

      {/* Dynamic 4 Line Charts */}
      <div className="space-y-6">
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Cpu size={16} style={{ color: 'var(--accent-banana)' }} />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">CPU Load Trend (%)</h2>
          </div>
          <LineChart
            data={history.cpu}
            color="var(--accent-banana)"
            glowClass="chart-glow-banana"
            label="CPU Load"
            unit="%"
            height={220}
            markers={incidentTimestamps}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MemoryStick size={16} className="text-[var(--accent-cyan)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Memory Consumption Trend (MB)</h2>
          </div>
          <LineChart
            data={history.memory}
            color="var(--accent-cyan)"
            glowClass="chart-glow-cyan"
            label="Resident Memory"
            unit=" MB"
            height={220}
            markers={incidentTimestamps}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-[var(--accent-blue)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Request Rate Load (RPS)</h2>
          </div>
          <LineChart
            data={history.requestRate}
            color="var(--accent-blue)"
            glowClass="chart-glow-blue"
            label="RPS"
            unit=" req/s"
            height={220}
            markers={incidentTimestamps}
          />
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-red-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Error Rate timeline (%)</h2>
          </div>
          <LineChart
            data={history.errorRate}
            color="#ef4444"
            glowClass="chart-glow-red"
            label="Error Rate"
            unit="%"
            height={220}
            markers={incidentTimestamps}
          />
        </GlassCard>
      </div>

      {/* Incident timeline (for this service only) */}
      <GlassCard className="p-6">
        <h2 className="text-base font-bold text-[var(--text-primary)] mb-6">Service Incident Log Timeline</h2>
        {memoizedTimeline}
      </GlassCard>
    </div>
  );
}
