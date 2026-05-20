import { useState } from 'react';
import { registerService, precheckService } from '../api/controlApi';
import type { ServiceRegistrationRequest } from '../types/api';
import { Plus, CheckCircle, XCircle, Loader2, Sparkles, AlertTriangle, ShieldCheck, Cpu } from 'lucide-react';
import GlassCard from '../components/glass/GlassCard';

const initialForm: ServiceRegistrationRequest = {
  serviceName: '', baseUrl: '', healthUrl: '',
  metricsUrl: '', logFilePath: '', dockerComposePath: '',
};

const fields: { key: keyof ServiceRegistrationRequest; label: string; placeholder: string }[] = [
  { key: 'serviceName',      label: 'Service Name',       placeholder: 'victim-python' },
  { key: 'baseUrl',          label: 'Base URL',            placeholder: 'http://localhost:8001' },
  { key: 'healthUrl',        label: 'Health Probe URL',    placeholder: 'http://localhost:8001/health' },
  { key: 'metricsUrl',       label: 'Prometheus Metrics URL', placeholder: 'http://localhost:8001/metrics' },
  { key: 'logFilePath',      label: 'Service Log File Path', placeholder: './VICTIMS/victim-python/app.log' },
  { key: 'dockerComposePath', label: 'Docker Compose File Path', placeholder: './VICTIMS/docker-compose.yml' },
];

export default function RegisterService() {
  const [form, setForm] = useState<ServiceRegistrationRequest>(initialForm);
  const [loading, setLoading] = useState(false);
  const [prechecking, setPrechecking] = useState(false);
  const [precheckStatus, setPrecheckStatus] = useState<'PENDING' | 'UP' | 'DOWN'>('PENDING');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const handlePrecheck = async () => {
    if (!form.metricsUrl.trim()) {
      showToast('error', 'Metrics URL is required for pre-check');
      return;
    }
    setPrechecking(true);
    setPrecheckStatus('PENDING');
    try {
      const res = await precheckService(form.metricsUrl);
      setPrecheckStatus(res.status);
      if (res.status === 'UP') {
        showToast('success', 'Metrics endpoint verified successfully!');
      } else {
        showToast('error', 'Metrics endpoint failed verification check.');
      }
    } catch (err) {
      setPrecheckStatus('DOWN');
      showToast('error', 'Could not reach the metrics precheck api.');
    } finally {
      setPrechecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of fields) {
      if (!form[f.key].trim()) {
        showToast('error', `${f.label} is required`);
        return;
      }
    }

    if (precheckStatus !== 'UP') {
      showToast('error', 'Please complete and pass the pre-check validation check first.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerService(form);
      if (res.status === 'REGISTERED') {
        showToast('success', `Service "${res.serviceId}" registered successfully!`);
        setForm(initialForm);
        setPrecheckStatus('PENDING');
      } else {
        showToast('error', 'Registration rejected by server');
      }
    } catch (err: any) {
      showToast('error', err?.response?.data?.reason ?? 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in space-y-6">
      {/* Toast Alert */}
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
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Register Victim Service</h1>
        <p className="text-sm mt-1 text-[var(--text-secondary)]">
          Enroll microservices to establish real-time HTTP metrics scraping and automated remediation policy guards.
        </p>
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: telemetry description & presets */}
        <div className="lg:col-span-5 space-y-6">
          <GlassCard className="p-5 space-y-4" style={{ borderLeft: '3px solid var(--accent-banana)' }}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Cpu size={14} style={{ color: 'var(--accent-banana)' }} />
              Service Telemetry Profile
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Every system registered requires an active metrics endpoint configured to export OpenMetrics/Prometheus formatted data. The AI intelligence plane monitors this feed to calculate system health baselines and discover failure events.
            </p>
            <div className="bg-white/5 p-4 rounded-xl space-y-2.5 border border-white/5">
              <p className="text-[10px] text-[var(--accent-cyan)] font-mono font-bold">REQUIREMENTS CHECKLIST</p>
              <ul className="text-[10px] text-[var(--text-secondary)] space-y-1.5 list-disc pl-4 font-medium">
                <li>Accessible host port exposing raw /metrics data</li>
                <li>Valid log file path accessible on server plane</li>
                <li>Correct docker compose config path mapping</li>
              </ul>
            </div>
          </GlassCard>

          {/* Quick Presets */}
          <GlassCard className="p-5">
            <div className="flex items-center gap-1.5 mb-4">
              <Sparkles size={14} style={{ color: 'var(--accent-banana)' }} />
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">Quick Presets</p>
            </div>
            <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
              {[
                { name: 'victim-python', port: 8001 },
                { name: 'victim-node', port: 8002 },
                { name: 'victim-memory-leak', port: 8003 },
                { name: 'victim-config-drift', port: 8004 },
              ].map(({ name, port }) => (
                <button
                  key={name}
                  onClick={() => {
                    setForm({
                      serviceName: name,
                      baseUrl: `http://localhost:${port}`,
                      healthUrl: `http://localhost:${port}/health`,
                      metricsUrl: `http://localhost:${port}/metrics`,
                      logFilePath: `./VICTIMS/${name}/app.log`,
                      dockerComposePath: './VICTIMS/docker-compose.yml',
                    });
                    setPrecheckStatus('PENDING');
                  }}
                  className="px-3 py-3 rounded-xl text-xs text-left transition-all hover:bg-white/5"
                  style={{
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ color: 'var(--accent-banana)' }} className="font-bold">●</span> {name}
                  <span className="block mt-0.5 text-[9px] text-[var(--text-muted)] font-mono">localhost:{port}</span>
                </button>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Right column: Form */}
        <div className="lg:col-span-7">
          <GlassCard className="p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {fields.map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs font-bold mb-2 uppercase tracking-widest text-[var(--text-secondary)]">
                    {label} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form[key]}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, [key]: e.target.value }));
                      if (key === 'metricsUrl') {
                        setPrecheckStatus('PENDING');
                      }
                    }}
                    placeholder={placeholder}
                    className="w-full px-4 py-2.5 rounded-xl text-xs outline-none transition-all"
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                    onFocus={(e) => (e.target.style.borderColor = 'var(--accent-cyan)')}
                    onBlur={(e) => (e.target.style.borderColor = 'var(--border-color)')}
                  />
                </div>
              ))}

              {/* Precheck & Status */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white/5 border border-white/5">
                <div>
                  <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold">Metrics Pre-Check</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    {precheckStatus === 'PENDING' && (
                      <span className="text-xs font-semibold text-[var(--text-muted)]">PENDING CHECK</span>
                    )}
                    {precheckStatus === 'UP' && (
                      <span className="text-xs font-extrabold text-[#10b981] flex items-center gap-1">
                        <ShieldCheck size={14} /> UP (VERIFIED)
                      </span>
                    )}
                    {precheckStatus === 'DOWN' && (
                      <span className="text-xs font-extrabold text-[#ef4444] flex items-center gap-1">
                        <AlertTriangle size={14} /> DOWN (FAILED)
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handlePrecheck}
                  disabled={prechecking || !form.metricsUrl.trim()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  {prechecking ? <Loader2 size={13} className="animate-spin" /> : 'Run Pre-Check'}
                </button>
              </div>

              {/* Submit Action */}
              <button
                type="submit"
                disabled={loading || precheckStatus !== 'UP'}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40"
                style={{
                  background: loading ? 'rgba(180,255,50,0.1)' : 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
                  color: loading ? 'var(--text-muted)' : '#0a0f0a',
                  border: 'none',
                  cursor: loading || precheckStatus !== 'UP' ? 'not-allowed' : 'pointer',
                  boxShadow: loading || precheckStatus !== 'UP' ? 'none' : '0 0 16px var(--glow-banana)',
                }}
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                {loading ? 'Enrolling Service...' : 'Register Verified Service'}
              </button>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
