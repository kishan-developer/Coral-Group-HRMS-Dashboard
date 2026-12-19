'use client';

import Card from '@/components/ui/Card/Card';

export interface DepartmentStat {
  name: string;
  present: number;
  total: number;
}

const COLORS = ['#94cb3d', '#3b82f6', '#f59e0b', '#a855f7', '#10b981'];
const SIZE = 200;
const R = 80;
const STROKE = 26;
const CIRC = 2 * Math.PI * R;

export default function DepartmentBreakdownChart({
  departments,
}: {
  departments: DepartmentStat[];
}) {
  const totalPresent = departments.reduce((s, d) => s + d.present, 0);
  let offset = 0;

  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
          Department Breakdown
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Present employees by department
        </p>
      </div>

      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              className="stroke-zinc-100 dark:stroke-zinc-800"
              strokeWidth={STROKE}
            />
            {totalPresent > 0 &&
              departments.map((d, i) => {
                if (d.present <= 0) return null;
                const portion = d.present / totalPresent;
                const dash = portion * CIRC;
                const seg = (
                  <circle
                    key={d.name}
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    fill="none"
                    stroke={COLORS[i % COLORS.length]}
                    strokeWidth={STROKE}
                    strokeDasharray={`${dash} ${CIRC - dash}`}
                    strokeDashoffset={-offset}
                    transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                    strokeLinecap="butt"
                  />
                );
                offset += dash;
                return seg;
              })}
            <text
              x={SIZE / 2}
              y={SIZE / 2 - 4}
              textAnchor="middle"
              className="fill-zinc-900 dark:fill-zinc-50 text-2xl font-bold"
            >
              {totalPresent}
            </text>
            <text
              x={SIZE / 2}
              y={SIZE / 2 + 16}
              textAnchor="middle"
              className="fill-zinc-500 dark:fill-zinc-400 text-[11px]"
            >
              Present today
            </text>
          </svg>
        </div>

        <div className="w-full space-y-2">
          {departments.length === 0 ? (
            <p className="text-xs text-zinc-400 text-center py-2">No department records yet</p>
          ) : (
            departments.map((d, i) => {
              const pct = d.total > 0 ? Math.round((d.present / d.total) * 100) : 0;
              return (
                <div key={d.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ background: COLORS[i % COLORS.length] }}
                      />
                      {d.name}
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {d.present}/{d.total} ·{' '}
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{pct}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Card>
  );
}
