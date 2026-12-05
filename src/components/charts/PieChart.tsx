'use client';

import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface PieChartProps {
  data: { label: string; value: number; color?: string }[];
  size?: number;
  className?: string;
}

const COLORS = ['#94cb3d', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

export default function PieChart({ data, size = 220, className }: PieChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 py-10 text-xs text-zinc-500">
        No chart data available
      </div>
    );
  }

  const chartData = data.map((d, i) => ({
    name: d.label,
    value: d.value,
    color: d.color || COLORS[i % COLORS.length],
  }));

  const outerRadius = Math.round(size * 0.42);
  const innerRadius = Math.round(outerRadius * 0.58);

  return (
    <div className={className} style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={false}
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            paddingAngle={3}
            cornerRadius={6}
            dataKey="value"
            stroke="none"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              borderWidth: '1px',
              padding: '8px 12px',
              fontSize: '12px',
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
            }}
          />
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
}
