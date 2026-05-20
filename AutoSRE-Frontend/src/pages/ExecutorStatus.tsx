import { useEffect, useState } from 'react';
import { Settings, Shield, RotateCcw, TrendingUp, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { getExecutorStatus, updatePolicy } from '../api/controlApi';
import GlassCard from '../components/glass/GlassCard';

const modeInfo: Record<string, { color: string; description: string; bg: string }> = {
  AUTO:                 { color: '#10b981', bg: 'rgba(16,185,129,0.06)',   description: 'AI fully autonomous — detects, diagnoses, and heals without human input.' },
  MANUAL:               { color: '#f59e0b', bg: 'rgba(245,158,11,0.06)',   description: 'AI diagnoses and recommends — human approval required before execution.' },
  OBSERVABILITY_ONLY:   { color: 'var(--text-secondary)', bg: 'rgba(255,255,255,0.03)',    description: 'AI observes and logs only — no healing actions taken.' },
};

export default function ExecutorStatus() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Policy configurations state
  const [mode, setMode] = useState<'AUTO' | 'MANUAL' | 'OBSERVABILITY_ONLY'>('AUTO');
  const [maxRestarts, setMaxRestarts] = useState(3);
  const [maxScale, setMaxScale] = useState(5);
  const [simulatedMode, setSimulatedMode] = useState(false);

  const fetchStatus = async () => {
    try {
      const data = await getExecutorStatus();
      if (data) {
        setMode(data.mode as any);
        setMaxRestarts(data.maxRestarts);
        setMaxScale(data.maxScale);
        setSimulatedMode(data.simulatedMode);
      }
    } catch (err) {
      console.error('Failed to get executor status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const handleApplyPolicy = async () => {
    setSaving(true);
    try {
      const res = await updatePolicy({
        mode,
        maxRestarts,
        maxScale,
        simulatedMode
      });
      if (res.status === 'SUCCESS') {
        showToast('success', 'Safety Policies updated successfully!');
      } else {
        showToast('error', 'Failed to update safety policy rules.');
      }
    } catch (err) {
      showToast('error', 'Error sending policy update request.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-glass h-8 w-48" />
        <div className="skeleton-glass h-24 w-full" />
      </div>
    );
  }

  const info = modeInfo[mode] ?? modeInfo['AUTO'];

  return (
    <div className="fade-in space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className="fixed top-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl fade-in z-50 animate-bounce"
          style={{
            background: toast.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
            border: `1px solid ${toast.type === 'success' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
            backdropFilter: 'blur(12px)',
          }}
        >
          {toast.type === 'success'
            ? <CheckCircle size={18} style={{ color: '#10b981' }} />
            : <XCircle size={18} style={{ color: '#ef4444' }} />}
          <p className="text-sm font-bold" style={{ color: toast.type === 'success' ? '#10b981' : '#ef4444' }}>
            {toast.message}
          </p>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Safety Policies</h1>
        <p className="text-sm mt-1 text-[var(--text-secondary)]">
          Configure safety guards, recovery limits, and execution modes for the SRE agent.
        </p>
      </div>

      {/* Mode Status Visual Indicator */}
      <GlassCard
        className="p-6 flex items-center gap-6"
        style={{ borderLeft: `4px solid ${info.color}`, boxShadow: `0 0 30px ${info.color}10` }}
      >
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ background: info.bg, border: `1px solid var(--border-color)` }}
        >
          <Shield size={28} style={{ color: info.color }} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1">Execution Mode</p>
          <p className="text-2xl font-extrabold" style={{ color: info.color }}>{mode}</p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">{info.description}</p>
        </div>
        {simulatedMode && (
          <div className="ml-auto px-3 py-1.5 rounded-xl text-[10px] font-bold bg-[#f59e0b]/10 border border-[#f59e0b]/20 text-[#f59e0b] tracking-wider uppercase shrink-0">
            SIMULATED ACTIVE
          </div>
        )}
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Options Form: Sliders & Toggles */}
        <div className="lg:col-span-8 space-y-6">
          <GlassCard className="p-6 space-y-6">
            <h2 className="text-xs font-semibold uppercase tracking-widest flex items-center gap-2 text-[var(--text-secondary)] border-b border-[var(--border-color)] pb-3">
              <Settings size={14} /> Safety Parameters
            </h2>

            {/* Sliders */}
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
                    <RotateCcw size={14} className="text-[var(--accent-cyan)]" /> Max Restarts Limit
                  </span>
                  <span className="font-mono font-bold text-[var(--accent-cyan)]">{maxRestarts} / 10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={maxRestarts}
                  onChange={(e) => setMaxRestarts(parseInt(e.target.value))}
                  className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-white/10"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
                    <TrendingUp size={14} style={{ color: 'var(--accent-banana)' }} /> Max Scale Replica Limit
                  </span>
                  <span className="font-mono font-bold" style={{ color: 'var(--accent-banana)' }}>{maxScale} / 10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={maxScale}
                  onChange={(e) => setMaxScale(parseInt(e.target.value))}
                  className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-white/10"
                />
              </div>
            </div>

            {/* Simulated Toggles */}
            <div className="pt-4 border-t border-[var(--border-color)] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">Simulate Actions</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Generate diagnostic logs and recommend healing without mutating service containers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSimulatedMode(!simulatedMode)}
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    simulatedMode ? 'bg-[#f59e0b]' : 'bg-white/10'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      simulatedMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Active Mode Picker */}
        <div className="lg:col-span-4 space-y-6">
          <GlassCard className="p-6 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)] border-b border-[var(--border-color)] pb-3">
              Guard Mode Selector
            </h2>
            <div className="space-y-2.5">
              {(['AUTO', 'MANUAL', 'OBSERVABILITY_ONLY'] as const).map((m) => {
                const isSelected = mode === m;
                const optColor = modeInfo[m].color;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className="w-full p-3.5 rounded-xl text-left transition-all border text-xs cursor-pointer flex items-center justify-between"
                    style={{
                      background: isSelected ? modeInfo[m].bg : 'rgba(255,255,255,0.01)',
                      borderColor: isSelected ? optColor : 'var(--border-color)',
                      color: isSelected ? optColor : 'var(--text-secondary)',
                    }}
                  >
                    <span className="font-bold tracking-wider">{m}</span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${isSelected ? 'animate-pulse' : ''}`}
                      style={{ background: optColor }}
                    />
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Save Trigger */}
      <div className="flex justify-end max-w-full">
        <button
          onClick={handleApplyPolicy}
          disabled={saving}
          className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-white flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          style={{
            background: 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
            color: '#0a0f0a',
            boxShadow: '0 0 16px var(--glow-banana)',
          }}
        >
          {saving && <Loader2 size={12} className="animate-spin" />}
          Apply Safety Policies
        </button>
      </div>
    </div>
  );
}
