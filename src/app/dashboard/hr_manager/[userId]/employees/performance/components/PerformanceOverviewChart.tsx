'use client';

import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface TrendPoint {
  name: string;
  performance: number;
  productivity: number;
  attendance: number;
}

export default function PerformanceOverviewChart({ data = [] }: { data?: TrendPoint[] }) {
  const [timeline, setTimeline] = useState('weekly');

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Employee Performance Trend</h2>
        <div className="flex gap-2 mt-2 sm:mt-0">
          {(['daily', 'weekly', 'monthly'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTimeline(t)}
              className={`px-3 py-1 text-sm rounded-lg capitalize transition-colors ${
                timeline === t
                  ? 'bg-[#94cb3d] text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-zinc-400">
          No performance trend data available yet.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-zinc-700" />
            <XAxis dataKey="name" stroke="#71717a" className="text-xs" />
            <YAxis stroke="#71717a" className="text-xs" domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgb(24 24 27)',
                border: '1px solid rgb(63 63 70)',
                borderRadius: '8px',
              }}
              itemStyle={{ color: '#f4f4f5' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="circle" />
            <Line type="monotone" dataKey="performance" stroke="#94cb3d" strokeWidth={2} name="Performance Score" dot={{ fill: '#94cb3d', strokeWidth: 2 }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="productivity" stroke="#3b82f6" strokeWidth={2} name="Productivity" dot={{ fill: '#3b82f6', strokeWidth: 2 }} activeDot={{ r: 6 }} />
            <Line type="monotone" dataKey="attendance" stroke="#8b5cf6" strokeWidth={2} name="Attendance" dot={{ fill: '#8b5cf6', strokeWidth: 2 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
