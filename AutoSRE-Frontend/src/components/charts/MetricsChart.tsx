import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import type { DataPoint } from '../../types/api';

interface MetricsChartProps {
  data: DataPoint[];
  color: string;
  label: string;
  unit?: string;
}

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card px-3 py-2" style={{ border: '1px solid #2a2f3d', minWidth: 100 }}>
        <p className="text-xs mb-1" style={{ color: '#475569' }}>
          {new Date(label * 1000).toLocaleTimeString()}
        </p>
        <p className="text-sm font-bold" style={{ color: payload[0].color }}>
          {payload[0].value?.toFixed(2)}{unit}
        </p>
      </div>
    );
  }
  return null;
};

export default function MetricsChart({ data, color, label, unit = '' }: MetricsChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full" style={{ color: '#475569', fontSize: 13 }}>
        No data yet
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-semibold mb-3 uppercase tracking-wider" style={{ color: '#94a3b8' }}>{label}</p>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2436" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={v => new Date(v * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            tick={{ fill: '#475569', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip unit={unit} />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: color, stroke: '#0f1117', strokeWidth: 2 }}
            isAnimationActive
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
