import { useNavigate } from 'react-router-dom';
import { ExternalLink, Heart, Activity, Cpu, MemoryStick, Zap, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import type { ServiceListResponse } from '../../types/api';
import { triggerManualHeal } from '../../api/controlApi';
import { useState, useRef } from 'react';
import axios from 'axios';

interface HealStatus {
  status: 'IDLE' | 'IN_PROGRESS' | 'HEALED' | 'FAILED' | 'ERROR';
  incidentId?: string;
  decisionType?: string;
  confidence?: number;
  reasoning?: string;
  reason?: string;
}

interface ServiceCardProps {
  service: ServiceListResponse;
  onHealTriggered?: () => void;
}

function getCpuColor(cpu: number): string {
  if (cpu < 60) return '#10b981';
  if (cpu < 80) return '#f59e0b';
  return '#ef4444';
}

function getCpuGlow(cpu: number): string {
  if (cpu < 60) return '0 0 16px rgba(16,185,129,0.2)';
  if (cpu < 80) return '0 0 16px rgba(245,158,11,0.2)';
  return '0 0 16px rgba(239,68,68,0.2)';
}

export default function ServiceCard({ service, onHealTriggered }: ServiceCardProps) {
  const navigate = useNavigate();
  const [healing, setHealing] = useState(false);
  const [healStatus, setHealStatus] = useState<HealStatus | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cpuColor = getCpuColor(service.cpuUsage);

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const handleHeal = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setHealing(true);
    setHealStatus({ status: 'IN_PROGRESS' });

    try {
      await triggerManualHeal(service.serviceName);

      // Poll /heal/status/{serviceId} every 2 seconds until resolved
      pollRef.current = setInterval(async () => {
        try {
          const res = await axios.get<HealStatus>(`/api/control/heal/status/${service.serviceName}`);
          const s = res.data;
          setHealStatus(s);
          if (s.status !== 'IN_PROGRESS') {
            stopPolling();
            setHealing(false);
            // Auto-clear after 8 seconds
            setTimeout(() => setHealStatus(null), 8000);
            onHealTriggered?.();
          }
        } catch { stopPolling(); setHealing(false); }
      }, 2000);

    } catch (err) {
      setHealStatus({ status: 'ERROR', reason: 'Failed to reach control plane' });
      setHealing(false);
      setTimeout(() => setHealStatus(null), 5000);
    }
  };

  return (
    <div
      className="glass-card glass-card-hover p-5 fade-in cursor-pointer"
      style={{ boxShadow: getCpuGlow(service.cpuUsage), borderTop: `2px solid ${cpuColor}` }}
      onClick={() => navigate(`/services/${service.serviceName}`)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="font-bold text-sm" style={{ color: '#f1f5f9' }}>{service.serviceName}</p>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{
                background: service.status === 'RUNNING' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                color: service.status === 'RUNNING' ? '#10b981' : '#ef4444',
                border: `1px solid ${service.status === 'RUNNING' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              }}
            >
              {service.status}
            </span>
            <span className="text-xs" style={{ color: '#475569' }}>
              {service.replicas} replica{service.replicas !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${cpuColor}20`, color: cpuColor }}
        >
          <Activity size={16} />
        </div>
      </div>

      {/* Metrics */}
      <div className="space-y-3 mb-4">
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs flex items-center gap-1" style={{ color: '#94a3b8' }}>
              <Cpu size={11} /> CPU
            </span>
            <span className="text-xs font-bold" style={{ color: cpuColor }}>{service.cpuUsage.toFixed(2)}%</span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: '#2a2f3d' }}>
            <div
              className="h-1.5 rounded-full transition-all duration-700"
              style={{ width: `${Math.min(service.cpuUsage, 100)}%`, background: cpuColor, boxShadow: `0 0 6px ${cpuColor}` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs flex items-center gap-1" style={{ color: '#94a3b8' }}>
              <MemoryStick size={11} /> Memory
            </span>
            <span className="text-xs font-bold" style={{ color: '#06b6d4' }}>{service.memoryUsage.toFixed(1)} MB</span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: '#2a2f3d' }}>
            <div
              className="h-1.5 rounded-full transition-all duration-700"
              style={{ width: `${Math.min((service.memoryUsage / 512) * 100, 100)}%`, background: '#06b6d4', boxShadow: '0 0 6px #06b6d4' }}
            />
          </div>
        </div>
      </div>

      {/* Heal Status Banner */}
      {healStatus && healStatus.status !== 'IDLE' && (
        <div
          className="rounded-lg p-3 mb-3 fade-in"
          style={{
            background:
              healStatus.status === 'HEALED'      ? 'rgba(16,185,129,0.1)'  :
              healStatus.status === 'FAILED'      ? 'rgba(239,68,68,0.1)'   :
              healStatus.status === 'ERROR'       ? 'rgba(239,68,68,0.1)'   :
              'rgba(124,58,237,0.1)',
            border: `1px solid ${
              healStatus.status === 'HEALED'      ? 'rgba(16,185,129,0.3)'  :
              healStatus.status === 'FAILED'      ? 'rgba(239,68,68,0.3)'   :
              healStatus.status === 'ERROR'       ? 'rgba(239,68,68,0.3)'   :
              'rgba(124,58,237,0.3)'
            }`,
          }}
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 mb-1">
            {healStatus.status === 'IN_PROGRESS' && <Loader2 size={12} className="animate-spin" style={{ color: '#a855f7' }} />}
            {healStatus.status === 'HEALED'       && <CheckCircle size={12} style={{ color: '#10b981' }} />}
            {(healStatus.status === 'FAILED' || healStatus.status === 'ERROR') && <XCircle size={12} style={{ color: '#ef4444' }} />}
            <span className="text-xs font-bold" style={{
              color: healStatus.status === 'HEALED' ? '#10b981' : healStatus.status === 'IN_PROGRESS' ? '#a855f7' : '#ef4444'
            }}>
              {healStatus.status === 'IN_PROGRESS' ? 'Healing in progress...' : healStatus.status}
            </span>
          </div>
          {healStatus.decisionType && (
            <p className="text-xs" style={{ color: '#94a3b8' }}>
              AI → <strong style={{ color: '#a855f7' }}>{healStatus.decisionType}</strong>
              {healStatus.confidence ? ` (${(healStatus.confidence * 100).toFixed(0)}% confidence)` : ''}
            </p>
          )}
          {healStatus.reason && <p className="text-xs mt-1" style={{ color: '#ef4444' }}>{healStatus.reason}</p>}
          {healStatus.incidentId && (
            <p className="text-xs mt-1 font-mono" style={{ color: '#475569' }}>{healStatus.incidentId}</p>
          )}
        </div>
      )}

      {/* Links + Actions */}
      <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid #2a2f3d' }}>
        <div className="flex gap-3">
          <a
            href={service.healthUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="text-xs flex items-center gap-1 transition-colors hover:underline"
            style={{ color: '#475569' }}
          >
            <Heart size={11} /> Health
          </a>
          <a
            href={service.metricsUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="text-xs flex items-center gap-1 transition-colors hover:underline"
            style={{ color: '#475569' }}
          >
            <ExternalLink size={11} /> Metrics
          </a>
        </div>
        <button
          onClick={handleHeal}
          disabled={healing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={{
            background: healing ? 'rgba(124,58,237,0.25)' : 'rgba(124,58,237,0.15)',
            border: '1px solid rgba(124,58,237,0.35)',
            color: '#a855f7',
            cursor: healing ? 'wait' : 'pointer',
          }}
        >
          {healing
            ? <Loader2 size={11} className="animate-spin" />
            : <Zap size={11} />
          }
          {healing ? 'Healing...' : 'Trigger Heal'}
        </button>
      </div>
    </div>
  );
}
