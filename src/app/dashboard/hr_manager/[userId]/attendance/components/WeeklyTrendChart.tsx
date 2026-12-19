'use client';

import { useState } from 'react';
import Card from '@/components/ui/Card/Card';

export interface WeeklyDayPoint {
  day: string;
  date?: string;
  present: number;
  late: number;
  absent: number;
}

const W = 720;
const H = 260;
const PAD = { top: 20, right: 20, bottom: 40, left: 40 };
const innerW = W - PAD.left - PAD.right;
const innerH = H - PAD.top - PAD.bottom;

const SERIES = [
  { key: 'present' as const, label: 'Present', color: '#94cb3d' },
  { key: 'late' as const, label: 'Late', color: '#f59e0b' },
  { key: 'absent' as const, label: 'Absent', color: '#ef4444' },
];

export default function WeeklyTrendChart({ data }: { data: WeeklyDayPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const safeData: WeeklyDayPoint[] =
    data.length > 0
      ? data
      : [
          { day: 'Mon', present: 0, late: 0, absent: 0 },
          { day: 'Tue', present: 0, late: 0, absent: 0 },
          { day: 'Wed', present: 0, late: 0, absent: 0 },
          { day: 'Thu', present: 0, late: 0, absent: 0 },
          { day: 'Fri', present: 0, late: 0, absent: 0 },
          { day: 'Sat', present: 0, late: 0, absent: 0 },
          { day: 'Sun', present: 0, late: 0, absent: 0 },
        ];

  const yTicks = 4;
  const maxTotal = Math.max(1, ...safeData.map((d) => d.present + d.late + d.absent));
  const tickStep = Math.max(1, Math.ceil(maxTotal / yTicks));
  const barW = innerW / safeData.length;

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Weekly Attendance Trend
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Present / Late / Absent across the last 7 days
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          {SERIES.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[560px]">
          {Array.from({ length: yTicks + 1 }).map((_, i) => {
            const v = i * tickStep;
            const y = PAD.top + innerH - (v / (tickStep * yTicks)) * innerH;
            return (
              <g key={i}>
                <line
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-zinc-200 dark:text-zinc-800"
                  strokeDasharray="3 3"
                />
                <text x={PAD.left - 8} y={y + 4} textAnchor="end" className="fill-zinc-400 text-[10px]">
                  {v}
                </text>
              </g>
            );
          })}

          {safeData.map((d, i) => {
            const total = d.present + d.late + d.absent;
            const x = PAD.left + i * barW + barW * 0.2;
            const w = barW * 0.6;
            let yCursor = PAD.top + innerH;
            const segs = SERIES.map((s) => {
              const h = total === 0 ? 0 : (d[s.key] / (tickStep * yTicks)) * innerH;
              yCursor -= h;
              return { y: yCursor, h, color: s.color, label: s.label, value: d[s.key] };
            });

            return (
              <g
                key={`${d.day}-${i}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                {hover === i && (
                  <rect
                    x={PAD.left + i * barW}
                    y={PAD.top}
                    width={barW}
                    height={innerH}
                    className="fill-zinc-100 dark:fill-zinc-800/40"
                  />
                )}
                {segs.map((seg, j) => (
                  <rect
                    key={j}
                    x={x}
                    y={seg.y}
                    width={w}
                    height={seg.h}
                    fill={seg.color}
                    rx={j === 0 ? 2 : 0}
                  />
                ))}
                <text
                  x={x + w / 2}
                  y={H - PAD.bottom + 18}
                  textAnchor="middle"
                  className="fill-zinc-500 dark:fill-zinc-400 text-[11px]"
                >
                  {d.day}
                </text>

                {hover === i && (
                  <g>
                    <rect
                      x={Math.min(W - 125, Math.max(PAD.left, x + w / 2 - 55))}
                      y={PAD.top + 4}
                      width={110}
                      height={62}
                      rx={4}
                      className="fill-zinc-900 dark:fill-zinc-50"
                    />
                    <text
                      x={Math.min(W - 70, Math.max(PAD.left + 55, x + w / 2))}
                      y={PAD.top + 20}
                      textAnchor="middle"
                      className="fill-white dark:fill-zinc-900 text-[10px] font-semibold"
                    >
                      {d.day} · Total {total}
                    </text>
                    {SERIES.map((s, k) => (
                      <text
                        key={s.key}
                        x={Math.min(W - 70, Math.max(PAD.left + 55, x + w / 2))}
                        y={PAD.top + 34 + k * 11}
                        textAnchor="middle"
                        className="fill-white dark:fill-zinc-900 text-[10px]"
                      >
                        {s.label}: {d[s.key]}
                      </text>
                    ))}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </Card>
  );
}
