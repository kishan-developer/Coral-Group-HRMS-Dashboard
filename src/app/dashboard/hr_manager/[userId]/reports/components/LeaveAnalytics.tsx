'use client';

import { Calendar } from 'lucide-react';

interface LeaveTypeStat {
  name: string;
  percentage: number;
  count: number;
}

interface LeaveAnalyticsProps {
  leaveTypes?: LeaveTypeStat[];
}

const COLORS = [
  { bg: 'bg-blue-500', stroke: '#3b82f6' },
  { bg: 'bg-green-500', stroke: '#22c55e' },
  { bg: 'bg-purple-500', stroke: '#a855f7' },
  { bg: 'bg-red-500', stroke: '#ef4444' },
  { bg: 'bg-amber-500', stroke: '#f59e0b' },
];

export default function LeaveAnalytics({ leaveTypes = [] }: LeaveAnalyticsProps) {
  let offset = 0;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
        <Calendar className="h-5 w-5 text-amber-500" />
        Leave Analytics
      </h2>

      {leaveTypes.length === 0 ? (
        <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No leave analytics data available.
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center mb-6">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                {leaveTypes.map((leave, idx) => {
                  const dashOffset = -offset;
                  offset += leave.percentage;
                  return (
                    <circle
                      key={leave.name}
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="none"
                      stroke={COLORS[idx % COLORS.length].stroke}
                      strokeWidth="3"
                      strokeDasharray={`${leave.percentage} 100`}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="space-y-2">
            {leaveTypes.map((leave, index) => (
              <div key={leave.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${COLORS[index % COLORS.length].bg}`} />
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">{leave.name}</span>
                </div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {leave.percentage}% ({leave.count})
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
