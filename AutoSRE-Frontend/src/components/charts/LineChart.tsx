import React from 'react';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export interface TimeDataPoint {
  timestamp: number | string;
  value: number;
}

interface LineChartProps {
  data: TimeDataPoint[];
  color?: string;
  glowClass?: 'chart-glow-cyan' | 'chart-glow-purple' | 'chart-glow-blue' | 'chart-glow-red' | 'chart-glow-banana';
  label: string;
  unit?: string;
  height?: number;
  markers?: number[]; // Timestamps for vertical AI intervention lines
}

export const LineChart: React.FC<LineChartProps> = ({
  data,
  color = '#06b6d4',
  glowClass = 'chart-glow-cyan',
  label,
  unit = '',
  height = 280,
  markers = [],
}) => {
  // Format timestamps nicely
  const formatXAxis = (tickItem: any) => {
    if (typeof tickItem === 'number') {
      // If it looks like a Unix timestamp (seconds or milliseconds)
      const date = new Date(tickItem * (tickItem < 10000000000 ? 1000 : 1));
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    return String(tickItem);
  };

  // Custom tooltips
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      let timeStr = '';
      if (typeof dataPoint.timestamp === 'number') {
        const date = new Date(dataPoint.timestamp * (dataPoint.timestamp < 10000000000 ? 1000 : 1));
        timeStr = date.toLocaleTimeString() + ' ' + date.toLocaleDateString();
      } else {
        timeStr = String(dataPoint.timestamp);
      }

      return (
        <div
          className="glass-card p-3"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--accent-cyan)',
            fontSize: '12px',
          }}
        >
          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {label}
          </p>
          <p className="mt-1" style={{ color: color, fontWeight: 'bold' }}>
            {payload[0].value.toFixed(2)}
            {unit}
          </p>
          <p className="mt-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {timeStr}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={data} margin={{ top: 15, right: 10, left: -20, bottom: 5 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border-color)"
            vertical={false}
          />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatXAxis}
            tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            dx={-8}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.08)' }} />

          {/* Render markers (incidents) */}
          {markers.map((ts, idx) => (
            <ReferenceLine
              key={idx}
              x={ts}
              stroke="#ef4444"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              label={{
                value: '▲ AI HEAL',
                fill: '#ef4444',
                fontSize: 9,
                fontWeight: 'bold',
                position: 'top',
                offset: 10,
              }}
            />
          ))}

          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, stroke: color, strokeWidth: 2, fill: 'var(--bg-page)' }}
            className={glowClass}
            isAnimationActive={true}
            animationDuration={600}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default LineChart;
