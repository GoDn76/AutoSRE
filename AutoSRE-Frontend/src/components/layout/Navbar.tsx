import { useState, useEffect } from 'react';
import { Sun, Moon, RefreshCw, Menu, Flame } from 'lucide-react';
import { useSystemStore } from '../../store/systemStore';
import { useTheme } from '../../theme/ThemeContext';
import { injectChaos, getChaosStatus, resetChaos } from '../../api/aiApi';

interface NavbarProps {
  onRefresh: () => void;
  isRefreshing?: boolean;
  isCollapsed: boolean;
  onToggleSidebar: () => void;
}

export default function Navbar({ onRefresh, isRefreshing, isCollapsed, onToggleSidebar }: NavbarProps) {
  const { isAiBrainOnline, lastRefresh, systemMetrics } = useSystemStore();
  const { theme, toggleTheme } = useTheme();

  // Chaos States
  const [isChaosOpen, setIsChaosOpen] = useState(false);
  const [activeService, setActiveService] = useState('victim-memory-leak');
  const [injecting, setInjecting] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [chaosStatus, setChaosStatus] = useState<{ active_injections: string[] }>({ active_injections: [] });

  const fetchChaosStatus = async () => {
    try {
      const data = await getChaosStatus();
      setChaosStatus(data);
    } catch (err) {
      console.error('Failed to get chaos status in navbar:', err);
    }
  };

  useEffect(() => {
    fetchChaosStatus();
    const interval = setInterval(fetchChaosStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleInject = async (type: string, defaultService: string) => {
    setInjecting(type);
    try {
      const target = activeService || defaultService;
      await injectChaos(type, target);
      await fetchChaosStatus();
    } catch (err) {
      console.error('Chaos injection failed:', err);
    } finally {
      setInjecting(null);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetChaos();
      await fetchChaosStatus();
    } catch (err) {
      console.error('Chaos reset failed:', err);
    } finally {
      setResetting(false);
    }
  };

  const hasActiveChaos = chaosStatus.active_injections && chaosStatus.active_injections.length > 0;

  return (
    <header
      style={{
        background: 'var(--surface-elevated)',
        backdropFilter: 'blur(24px) saturate(1.4)',
        borderBottom: '1px solid var(--border-color)',
        height: 56,
        position: 'fixed',
        top: 0,
        left: isCollapsed ? 68 : 230,
        right: 0,
        zIndex: 30,
        transition: 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1), background 0.3s ease, border-color 0.3s ease',
      }}
      className="flex items-center justify-between px-6 shadow-sm"
    >
      {/* Left: Toggle Sidebar & Mode Badge */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg transition-all hover:scale-105 active:scale-95"
          style={{
            background: 'rgba(180, 255, 50, 0.04)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          <Menu size={16} />
        </button>

        <div
          className="px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase"
          style={{
            background: 'rgba(180, 255, 50, 0.08)',
            border: '1px solid rgba(180, 255, 50, 0.15)',
            color: 'var(--accent-banana)',
            letterSpacing: '0.15em',
          }}
        >
          AUTO SRE PILOT
        </div>
        {systemMetrics && (
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {systemMetrics.totalServices} services active
          </span>
        )}
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-5">
        {lastRefresh && (
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Last scan: {lastRefresh.toLocaleTimeString()}
          </span>
        )}

        {/* Chaos Engine Developer Tool */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setIsChaosOpen(!isChaosOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105"
            style={{
              background: hasActiveChaos 
                ? 'rgba(239, 68, 68, 0.08)' 
                : 'rgba(255, 255, 255, 0.03)',
              border: hasActiveChaos 
                ? '1px solid rgba(239, 68, 68, 0.3)' 
                : '1px solid var(--border-color)',
              color: hasActiveChaos ? '#ef4444' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
            title="Chaos Testing Engine"
          >
            <Flame size={14} className={hasActiveChaos ? 'animate-pulse' : ''} />
            <span>Chaos Engine</span>
            {hasActiveChaos && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
            )}
          </button>

          {isChaosOpen && (
            <>
              {/* Backdrop transparent mask to close on click outside */}
              <div 
                style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 998 }} 
                onClick={() => setIsChaosOpen(false)} 
              />
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '100%',
                  marginTop: 8,
                  width: 320,
                  background: 'var(--surface-elevated)',
                  backdropFilter: 'blur(30px) saturate(1.5)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 12,
                  padding: 16,
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
                  zIndex: 999,
                }}
                className="fade-in text-[var(--text-primary)]"
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-white/5">
                  <div className="flex items-center gap-1.5">
                    <Flame size={14} className="text-red-500" />
                    <span className="text-xs font-bold uppercase tracking-wider">Chaos Injector</span>
                  </div>
                  <button
                    onClick={handleReset}
                    disabled={resetting}
                    className="text-[10px] font-bold text-red-400 hover:text-red-300 bg-red-950/20 px-2 py-1 rounded border border-red-500/20 cursor-pointer disabled:opacity-50 transition-all"
                  >
                    Reset Faults
                  </button>
                </div>

                {/* Target Picker */}
                <div className="mb-4">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] mb-1.5">Target Microservice</p>
                  <div className="grid grid-cols-4 gap-1">
                    {['victim-memory-leak', 'victim-python', 'victim-node', 'victim-unfixable'].map((service) => {
                      const label = service.replace('victim-', '');
                      return (
                        <button
                          key={service}
                          onClick={() => setActiveService(service)}
                          className="text-[9px] font-mono py-1 rounded border transition-all cursor-pointer truncate"
                          style={{
                            borderColor: activeService === service ? 'var(--accent-banana)' : 'var(--border-color)',
                            background: activeService === service ? 'rgba(180, 255, 50, 0.08)' : 'transparent',
                            color: activeService === service ? 'var(--accent-banana)' : 'var(--text-secondary)',
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Fault Buttons */}
                <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                  {[
                    { type: 'memory_leak', name: 'Memory Leak (OOM)', defaultService: 'victim-memory-leak', color: '#ef4444' },
                    { type: 'cpu_spike', name: 'CPU Intensive Spike', defaultService: 'victim-python', color: '#f97316' },
                    { type: 'redis_timeout', name: 'Redis Connection Timeout', defaultService: 'victim-node', color: '#eab308' },
                    { type: 'victim_crash', name: 'Direct Service Crash', defaultService: 'victim-memory-leak', color: '#a855f7' },
                    { type: 'cascading_failure', name: 'Cascading Dependency Fail', defaultService: 'victim-node', color: '#ec4899' }
                  ].map((chaos) => {
                    const isCurrentlyActive = chaosStatus.active_injections && chaosStatus.active_injections.includes(chaos.type);
                    return (
                      <button
                        key={chaos.type}
                        onClick={() => handleInject(chaos.type, chaos.defaultService)}
                        disabled={injecting === chaos.type || isCurrentlyActive}
                        className="w-full text-left px-3 py-2 rounded-lg border text-[11px] font-semibold flex items-center justify-between cursor-pointer transition-all hover:bg-white/5"
                        style={{
                          borderColor: isCurrentlyActive ? `${chaos.color}40` : 'var(--border-color)',
                          background: isCurrentlyActive ? `${chaos.color}08` : 'transparent',
                          color: isCurrentlyActive ? chaos.color : 'var(--text-secondary)',
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: chaos.color,
                              boxShadow: `0 0 6px ${chaos.color}`,
                            }}
                          />
                          {chaos.name}
                        </span>
                        <span className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] font-mono">
                          {isCurrentlyActive ? 'ACTIVE' : injecting === chaos.type ? 'Injecting...' : 'INJECT'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg transition-all hover:scale-105"
          style={{
            background: 'rgba(180, 255, 50, 0.04)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div className="flex items-center gap-2">
          <div
            className="status-dot"
            style={{
              background: isAiBrainOnline ? 'var(--accent-banana)' : '#ef4444',
              boxShadow: isAiBrainOnline ? '0 0 8px var(--accent-banana)' : '0 0 8px #ef4444',
            }}
          />
          <span className="text-xs font-medium" style={{ color: isAiBrainOnline ? 'var(--accent-banana)' : '#ef4444' }}>
            AI Engine {isAiBrainOnline ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-105"
          style={{
            background: 'rgba(180, 255, 50, 0.06)',
            border: '1px solid rgba(180, 255, 50, 0.1)',
            color: 'var(--accent-banana)',
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
          Scan Now
        </button>
      </div>
    </header>
  );
}
