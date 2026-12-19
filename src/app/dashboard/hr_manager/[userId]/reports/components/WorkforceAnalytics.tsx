'use client';

import { PieChart } from 'lucide-react';

interface DistItem {
  label: string;
  percentage: number;
  count: number;
}

interface WorkforceAnalyticsProps {
  departmentDistribution?: DistItem[];
  genderDistribution?: DistItem[];
}

const DEPT_COLORS = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-amber-500', 'bg-teal-500', 'bg-indigo-500'];
const GENDER_COLORS = ['bg-teal-500', 'bg-pink-500', 'bg-purple-500'];

export default function WorkforceAnalytics({
  departmentDistribution = [],
  genderDistribution = [],
}: WorkforceAnalyticsProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
        <PieChart className="h-5 w-5 text-blue-500" />
        Workforce Analytics
      </h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">Employee Distribution</p>

      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Department Wise Employees</p>
          {departmentDistribution.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4">No employee department data available.</p>
          ) : (
            <div className="space-y-2">
              {departmentDistribution.map((item, idx) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className="flex-1 bg-zinc-200 dark:bg-zinc-700 rounded-full h-3">
                    <div
                      className={`${DEPT_COLORS[idx % DEPT_COLORS.length]} h-3 rounded-full`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400 min-w-[110px] text-right">
                    {item.label}: {item.percentage}% ({item.count})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-4">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Gender Distribution</p>
          {genderDistribution.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4">No gender distribution data available.</p>
          ) : (
            <div className="space-y-2">
              {genderDistribution.map((item, idx) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className="flex-1 bg-zinc-200 dark:bg-zinc-700 rounded-full h-3">
                    <div
                      className={`${GENDER_COLORS[idx % GENDER_COLORS.length]} h-3 rounded-full`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400 min-w-[110px] text-right">
                    {item.label}: {item.percentage}% ({item.count})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
