import type { ReactNode } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: number;
  accentColor?: string;
  loading?: boolean;
}

export default function KPICard({
  title, value, subtitle, icon, trend, accentColor = '#7c3aed', loading
}: KPICardProps) {
  if (loading) {
    return (
      <div className="glass-card p-5" style={{ minHeight: 120 }}>
        <div className="skeleton h-3 w-20 mb-3" />
        <div className="skeleton h-8 w-28 mb-2" />
        <div className="skeleton h-2 w-16" />
      </div>
    );
  }

  return (
    <div
      className="glass-card glass-card-hover p-5 fade-in"
      style={{ borderLeft: `3px solid ${accentColor}` }}
    >
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#94a3b8' }}>{title}</p>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${accentColor}20`, color: accentColor }}
        >
          {icon}
        </div>
      </div>
      <p className="text-3xl font-bold mb-1" style={{ color: '#f1f5f9', fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </p>
      <div className="flex items-center gap-2">
        {trend !== undefined && (
          <span className="flex items-center gap-1 text-xs" style={{ color: trend >= 0 ? '#10b981' : '#ef4444' }}>
            {trend >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {Math.abs(trend)}%
          </span>
        )}
        {subtitle && <p className="text-xs" style={{ color: '#475569' }}>{subtitle}</p>}
      </div>
    </div>
  );
}
