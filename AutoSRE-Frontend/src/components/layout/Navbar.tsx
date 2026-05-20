import { Sun, Moon, RefreshCw, Menu } from 'lucide-react';
import { useSystemStore } from '../../store/systemStore';
import { useTheme } from '../../theme/ThemeContext';

interface NavbarProps {
  onRefresh: () => void;
  isRefreshing?: boolean;
  isCollapsed: boolean;
  onToggleSidebar: () => void;
}

export default function Navbar({ onRefresh, isRefreshing, isCollapsed, onToggleSidebar }: NavbarProps) {
  const { isAiBrainOnline, lastRefresh, systemMetrics } = useSystemStore();
  const { theme, toggleTheme } = useTheme();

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
