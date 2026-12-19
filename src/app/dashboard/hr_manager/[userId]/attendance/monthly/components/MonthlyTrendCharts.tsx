'use client';

import Card from '@/components/ui/Card/Card';

export interface TrendData {
  label: string;
  present: number;
  absent: number;
}

export interface StatusData {
  label: string;
  value: number;
  color: string;
  dotClass: string;
}

interface Props {
  trendData?: TrendData[];
  statusData?: StatusData[];
}

export default function MonthlyTrendCharts({ trendData = [], statusData = [] }: Props) {
  const maxValue = Math.max(1, ...trendData.map((d) => d.present + d.absent));
  const totalStatus = statusData.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Daily Attendance Trend */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-6">
          Attendance Trend
        </h3>
        {trendData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-zinc-400">
            No attendance trend data recorded for this period.
          </div>
        ) : (
          <>
            <div className="relative h-64">
              <div className="absolute left-0 top-0 bottom-8 w-12 flex flex-col justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>{maxValue}</span>
                <span>{Math.round(maxValue * 0.75)}</span>
                <span>{Math.round(maxValue * 0.5)}</span>
                <span>{Math.round(maxValue * 0.25)}</span>
                <span>0</span>
              </div>

              <div className="ml-14 h-full flex items-end gap-2 border-l border-b border-zinc-200 dark:border-zinc-700 pb-6 px-2">
                {trendData.map((data, idx) => {
                  const presentHeight = (data.present / maxValue) * 100;
                  const absentHeight = (data.absent / maxValue) * 100;
                  return (
                    <div key={`${data.label}-${idx}`} className="flex-1 h-full flex flex-col justify-end items-center gap-0.5">
                      <div className="w-full h-full flex flex-col justify-end gap-0.5">
                        <div
                          className="w-full bg-green-500 rounded-t hover:opacity-80 transition-opacity"
                          style={{ height: `${presentHeight}%` }}
                          title={`Present: ${data.present}`}
                        />
                        <div
                          className="w-full bg-red-500 rounded-b hover:opacity-80 transition-opacity"
                          style={{ height: `${absentHeight}%` }}
                          title={`Absent: ${data.absent}`}
                        />
                      </div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {data.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-green-500" />
                <span className="text-sm text-zinc-600 dark:text-zinc-400">Present</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-red-500" />
                <span className="text-sm text-zinc-600 dark:text-zinc-400">Absent</span>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Donut Chart - Status Breakdown */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-6">
          Status Breakdown
        </h3>
        {totalStatus === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-zinc-400">
            No status breakdown available for this period.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-center">
              <div className="relative w-48 h-48">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                  {statusData.map((item, index) => {
                    if (item.value <= 0) return null;
                    const percentage = (item.value / totalStatus) * 100;
                    const circumference = 2 * Math.PI * 40;
                    const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
                    const offset =
                      index === 0
                        ? 0
                        : statusData
                            .slice(0, index)
                            .reduce((sum, d) => sum + (d.value / totalStatus) * circumference, 0);

                    return (
                      <circle
                        key={item.label}
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke={item.color}
                        strokeWidth="12"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={-offset}
                        className="hover:opacity-80 transition-opacity"
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{totalStatus}</div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">Total</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              {statusData.map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded ${item.dotClass}`} />
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {item.label}: {item.value}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
