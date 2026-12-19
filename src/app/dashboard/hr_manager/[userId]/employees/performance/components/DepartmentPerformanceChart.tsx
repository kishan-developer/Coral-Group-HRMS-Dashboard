'use client';

import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface DeptPerfPoint {
  department: string;
  performance: number;
  achievement: number;
  attendance: number;
}

export default function DepartmentPerformanceChart({ data = [] }: { data?: DeptPerfPoint[] }) {
  const [selectedMetric, setSelectedMetric] = useState('performance');

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Department Performance</h2>
        <div className="flex gap-2 mt-2 sm:mt-0">
          {(['performance', 'achievement', 'attendance'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setSelectedMetric(m)}
              className={`px-3 py-1 text-sm rounded-lg capitalize transition-colors ${
                selectedMetric === m
                  ? 'bg-[#94cb3d] text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-zinc-400">
          No department performance metrics available yet.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-zinc-700" />
            <XAxis dataKey="department" stroke="#71717a" className="text-xs" />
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
            <Bar dataKey="performance" fill="#94cb3d" name="Performance Score" radius={[4, 4, 0, 0]} />
            <Bar dataKey="achievement" fill="#3b82f6" name="Achievement %" radius={[4, 4, 0, 0]} />
            <Bar dataKey="attendance" fill="#8b5cf6" name="Attendance %" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
