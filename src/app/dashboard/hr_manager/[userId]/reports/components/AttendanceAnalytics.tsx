'use client';

import { BarChart3 } from 'lucide-react';

interface AttendanceAnalyticsProps {
  presentPct?: number;
  absentPct?: number;
  latePct?: number;
  leavePct?: number;
  monthlyTrend?: Array<{ label: string; pct: number }>;
}

export default function AttendanceAnalytics({
  presentPct = 0,
  absentPct = 0,
  latePct = 0,
  leavePct = 0,
  monthlyTrend = [],
}: AttendanceAnalyticsProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-green-500" />
        Attendance Analytics
      </h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">Monthly trends visualization</p>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-lg">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Present</p>
            <p className="text-lg font-bold text-green-600">{presentPct.toFixed(1)}%</p>
          </div>
          <div className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-lg">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Absent</p>
            <p className="text-lg font-bold text-red-600">{absentPct.toFixed(1)}%</p>
          </div>
          <div className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-lg">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Late</p>
            <p className="text-lg font-bold text-amber-600">{latePct.toFixed(1)}%</p>
          </div>
          <div className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-lg">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Leave</p>
            <p className="text-lg font-bold text-blue-600">{leavePct.toFixed(1)}%</p>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-4">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">Monthly Trend</p>
          {monthlyTrend.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">No attendance trend data available.</p>
          ) : (
            <>
              <div className="flex items-end gap-2 h-32">
                {monthlyTrend.map((m) => (
                  <div
                    key={m.label}
                    className="flex-1 bg-green-500 rounded-t"
                    style={{ height: `${Math.min(100, Math.max(2, m.pct))}%` }}
                    title={`${m.label}: ${m.pct}%`}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {monthlyTrend.map((m) => (
                  <span key={m.label}>{m.label}</span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
