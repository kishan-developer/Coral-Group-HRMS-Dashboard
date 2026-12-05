'use client';

import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface LineChartProps {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  className?: string;
}

export default function LineChart({
  data,
  color = '#94cb3d',
  height = 240,
  className,
}: LineChartProps) {
  if (data.length < 2) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 py-10 text-xs text-zinc-500">
        Not enough data to plot trend
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: d.label,
    value: d.value,
  }));

  return (
    <div className={className} style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height={height}>
        <RechartsLineChart
          data={chartData}
          margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="4 4"
            vertical={false}
            strokeOpacity={0.35}
          />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11 }}
            dx={-4}
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              borderWidth: '1px',
              padding: '8px 12px',
              fontSize: '12px',
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: color, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: color, strokeWidth: 2 }}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}
