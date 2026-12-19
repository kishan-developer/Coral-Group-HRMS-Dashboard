'use client';

import { useMemo, useState } from 'react';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { LeaveRequestItem } from './LeaveRequestsTable';

const COLORS = ['#94cb3d', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#6b7280'];

export default function LeaveStatistics({ leaves = [] }: { leaves?: LeaveRequestItem[] }) {
  const [chartType, setChartType] = useState<'pie' | 'line'>('pie');

  const pieData = useMemo(() => {
    const byType: Record<string, number> = {};
    leaves.forEach((l) => {
      const k = l.leaveType || 'Other';
      byType[k] = (byType[k] || 0) + 1;
    });
    return Object.entries(byType).map(([name, value], idx) => ({
      name,
      value,
      color: COLORS[idx % COLORS.length],
    }));
  }, [leaves]);

  const lineData = useMemo(() => {
    const byMonth: Record<string, { month: string; requests: number; approvals: number; rejections: number }> = {};
    leaves.forEach((l) => {
      if (!l.from) return;
      const d = new Date(l.from);
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      if (!byMonth[label]) byMonth[label] = { month: label, requests: 0, approvals: 0, rejections: 0 };
      byMonth[label].requests += 1;
      if (l.status === 'approved') byMonth[label].approvals += 1;
      if (l.status === 'rejected') byMonth[label].rejections += 1;
    });
    return Object.values(byMonth);
  }, [leaves]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {chartType === 'pie' ? 'Leave Distribution' : 'Monthly Leave Trend'}
        </h2>
        <div className="flex gap-2 mt-2 sm:mt-0">
          <button
            onClick={() => setChartType('pie')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              chartType === 'pie'
                ? 'bg-[#94cb3d] text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
          >
            Pie Chart
          </button>
          <button
            onClick={() => setChartType('line')}
            className={`px-3 py-1 text-sm rounded-lg transition-colors ${
              chartType === 'line'
                ? 'bg-[#94cb3d] text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
          >
            Line Chart
          </button>
        </div>
      </div>

      {leaves.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-sm text-zinc-400">
          No leave statistics available yet.
        </div>
      ) : chartType === 'pie' ? (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgb(24 24 27)',
                border: '1px solid rgb(63 63 70)',
                borderRadius: '8px',
              }}
              itemStyle={{ color: '#f4f4f5' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={lineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-zinc-700" />
            <XAxis dataKey="month" stroke="#71717a" className="text-xs" />
            <YAxis stroke="#71717a" className="text-xs" />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgb(24 24 27)',
                border: '1px solid rgb(63 63 70)',
                borderRadius: '8px',
              }}
              itemStyle={{ color: '#f4f4f5' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Line type="monotone" dataKey="requests" stroke="#94cb3d" strokeWidth={2} name="Requests" />
            <Line type="monotone" dataKey="approvals" stroke="#3b82f6" strokeWidth={2} name="Approvals" />
            <Line type="monotone" dataKey="rejections" stroke="#ef4444" strokeWidth={2} name="Rejections" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
