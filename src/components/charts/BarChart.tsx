'use client';

import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface BarChartProps {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  className?: string;
}

export default function BarChart({
  data,
  color = '#94cb3d',
  height = 240,
  className,
}: BarChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 py-10 text-xs text-zinc-500">
        No chart data available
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
        <RechartsBarChart
          data={chartData}
          margin={{ top: 12, right: 12, left: -12, bottom: 4 }}
          barCategoryGap="24%"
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
            cursor={{ fillOpacity: 0.08, radius: 8 }}
            contentStyle={{
              borderRadius: '12px',
              borderWidth: '1px',
              padding: '8px 12px',
              fontSize: '12px',
              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
            }}
          />
          <Bar
            dataKey="value"
            fill={color}
            radius={[8, 8, 2, 2]}
            maxBarSize={38}
          />
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}
