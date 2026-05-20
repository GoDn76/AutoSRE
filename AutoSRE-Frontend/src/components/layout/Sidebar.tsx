import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Server, AlertTriangle, Brain,
  Database, Settings, Plus, Zap, Activity, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useSystemStore } from '../../store/systemStore';

const links = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/dashboard', label: 'Dashboard', icon: Activity },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/metrics', label: 'Infrastructure', icon: Activity },
  { to: '/ai', label: 'AI Status', icon: Brain },
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
  { to: '/register', label: 'Register Service', icon: Plus },
  { to: '/rag-memory', label: 'RAG Memory', icon: Database },
  { to: '/executor', label: 'Executor Setting', icon: Settings },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const { isAiBrainOnline } = useSystemStore();

  return (
    <aside
      style={{
        background: 'var(--surface-elevated)',
        backdropFilter: 'blur(24px) saturate(1.4)',
        borderRight: '1px solid var(--border-color)',
        width: isCollapsed ? 68 : 230,
        minHeight: '100vh',
        transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      className="flex flex-col py-6 px-3 fixed top-0 left-0 z-40 scrollbar-custom overflow-y-auto"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-2 mb-8 relative">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--accent-banana), var(--accent-cyan))',
            boxShadow: '0 0 20px var(--glow-banana)',
          }}
        >
          <Zap size={18} style={{ color: '#0a0f0a' }} />
        </div>
        {!isCollapsed && (
          <div className="fade-in">
            <p className="text-xs font-bold" style={{ color: 'var(--accent-banana)', letterSpacing: 2, fontSize: 11 }}>OPSMIND</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)', fontSize: 9 }}>AutoSRE Engine v2.0</p>
          </div>
        )}
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={onToggle}
        className="absolute top-7 -right-3 w-6 h-6 rounded-full border flex items-center justify-center transition-all hover:scale-110"
        style={{
          cursor: 'pointer',
          zIndex: 50,
          background: 'var(--surface-elevated)',
          borderColor: 'rgba(180, 255, 50, 0.1)',
          color: 'var(--text-secondary)',
        }}
      >
        {isCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      {/* AI Status Pill */}
      <div
        className="mx-1 mb-6 px-2.5 py-2 rounded-xl flex items-center gap-2"
        style={{
          background: isAiBrainOnline ? 'rgba(180, 255, 50, 0.04)' : 'rgba(239, 68, 68, 0.04)',
          border: `1px solid ${isAiBrainOnline ? 'rgba(180, 255, 50, 0.12)' : 'rgba(239, 68, 68, 0.15)'}`,
          justifyContent: isCollapsed ? 'center' : 'flex-start',
        }}
      >
        <div
          className="status-dot shrink-0"
          style={{
            background: isAiBrainOnline ? 'var(--accent-banana)' : '#ef4444',
            boxShadow: isAiBrainOnline ? '0 0 10px var(--accent-banana)' : '0 0 10px #ef4444',
          }}
        />
        {!isCollapsed && (
          <div className="fade-in">
            <p className="text-xs font-bold" style={{ color: isAiBrainOnline ? 'var(--accent-banana)' : '#ef4444', fontSize: 10 }}>
              BRAIN {isAiBrainOnline ? 'ONLINE' : 'OFFLINE'}
            </p>
          </div>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex flex-col gap-1 flex-1">
        {!isCollapsed && (
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)] fade-in">
            Navigation
          </p>
        )}
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={isCollapsed ? label : undefined}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              gap: isCollapsed ? '0px' : '12px',
              padding: '10px 14px',
              borderRadius: '10px',
              color: isActive ? 'var(--accent-banana)' : 'var(--text-secondary)',
              background: isActive ? 'rgba(180, 255, 50, 0.06)' : 'transparent',
              border: isActive ? '1px solid rgba(180, 255, 50, 0.1)' : '1px solid transparent',
              textDecoration: 'none',
              transition: 'all 0.25s ease',
              fontSize: '13px',
              fontWeight: isActive ? 600 : 450,
              letterSpacing: '0.01em',
            })}
          >
            <Icon size={16} className="shrink-0" />
            {!isCollapsed && <span className="fade-in">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom brand */}
      <div className="px-1 mt-6 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
        <div className="flex items-center gap-2" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
          <Zap size={13} style={{ color: 'var(--accent-banana)' }} className="shrink-0" />
          {!isCollapsed && (
            <p className="text-xs text-[var(--text-secondary)] font-medium fade-in" style={{ fontSize: 11 }}>
              Autonomous Healing
            </p>
          )}
        </div>
        {!isCollapsed && (
          <p className="text-[10px] mt-1 text-[var(--text-muted)] pl-5 fade-in">
            v2.0.0 · Nano Banana
          </p>
        )}
      </div>
    </aside>
  );
}
