import { Sun, Moon, RefreshCw } from 'lucide-react';
import { useSystemStore } from '../../store/systemStore';
import { useTheme } from '../../theme/ThemeContext';

interface NavbarProps {
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export default function Navbar({ onRefresh, isRefreshing }: NavbarProps) {
  const { isAiBrainOnline, lastRefresh, systemMetrics } = useSystemStore();
  const { theme, toggleTheme } = useTheme();

  return (
    <header
      style={{
        background: 'var(--card-bg)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-color)',
        height: 56,
        position: 'fixed',
        top: 0,
        left: 220,
        right: 0,
        zIndex: 30,
        transition: 'background 0.3s ease, border-color 0.3s ease',
      }}
      className="flex items-center justify-between px-6 shadow-sm"
    >
      {/* Left: Mode Badge */}
      <div className="flex items-center gap-4">
        <div
          className="px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase"
          style={{
            background: 'rgba(124,58,237,0.15)',
            border: '1px solid rgba(124,58,237,0.3)',
            color: 'var(--accent-purple)',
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

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg transition-colors"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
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
            className="w-2.5 h-2.5 rounded-full"
            style={{
              background: isAiBrainOnline ? '#10b981' : '#ef4444',
              boxShadow: isAiBrainOnline ? '0 0 8px #10b981' : '0 0 8px #ef4444',
            }}
          />
          <span className="text-xs font-medium" style={{ color: isAiBrainOnline ? '#10b981' : '#ef4444' }}>
            AI Engine {isAiBrainOnline ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-secondary)',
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
