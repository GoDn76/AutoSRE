import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  hoverable?: boolean;
  status?: 'healthy' | 'warning' | 'critical' | 'neutral';
}

const statusBorderMap: Record<string, string> = {
  healthy: 'rgba(0, 229, 204, 0.15)',
  warning: 'rgba(180, 255, 50, 0.2)',
  critical: 'rgba(239, 68, 68, 0.2)',
  neutral: 'var(--card-border)',
};

const statusGlowMap: Record<string, string> = {
  healthy: '0 0 32px rgba(0, 229, 204, 0.06)',
  warning: '0 0 32px rgba(180, 255, 50, 0.06)',
  critical: '0 0 32px rgba(239, 68, 68, 0.06)',
  neutral: 'var(--card-shadow)',
};

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  style,
  hoverable = false,
  status = 'neutral',
}) => {
  return (
    <div
      className={`glass-card ${hoverable ? 'glass-card-hover' : ''} ${className}`}
      style={{
        borderColor: statusBorderMap[status],
        boxShadow: statusGlowMap[status],
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export default GlassCard;
