'use client';

import { Calendar, Users, UserCheck, UserX, Timer, LogOut, Briefcase, LucideIcon } from 'lucide-react';
import Card from '@/components/ui/Card/Card';

export interface MonthlySummaryStats {
  workingDays: number;
  totalEmployees: number;
  avgPresentPct: number;
  avgAbsentPct: number;
  avgLatePct: number;
  avgEarlyOutPct: number;
  casualLeaveCount: number;
  sickLeaveCount: number;
}

interface Widget {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

const DEFAULT_STATS: MonthlySummaryStats = {
  workingDays: 0,
  totalEmployees: 0,
  avgPresentPct: 0,
  avgAbsentPct: 0,
  avgLatePct: 0,
  avgEarlyOutPct: 0,
  casualLeaveCount: 0,
  sickLeaveCount: 0,
};

export default function MonthlySummaryWidgets({ stats = DEFAULT_STATS }: { stats?: MonthlySummaryStats }) {
  const widgets: Widget[] = [
    { title: 'Working Days', value: stats.workingDays, icon: Calendar, iconBg: 'bg-zinc-100 dark:bg-zinc-800', iconColor: 'text-zinc-600 dark:text-zinc-400' },
    { title: 'Total Employees', value: stats.totalEmployees, icon: Users, iconBg: 'bg-blue-100 dark:bg-blue-900/30', iconColor: 'text-blue-600 dark:text-blue-400' },
    { title: 'Avg. Present %', value: `${stats.avgPresentPct}%`, icon: UserCheck, iconBg: 'bg-green-100 dark:bg-green-900/30', iconColor: 'text-green-600 dark:text-green-400' },
    { title: 'Avg. Absent %', value: `${stats.avgAbsentPct}%`, icon: UserX, iconBg: 'bg-red-100 dark:bg-red-900/30', iconColor: 'text-red-600 dark:text-red-400' },
    { title: 'Avg. Late In %', value: `${stats.avgLatePct}%`, icon: Timer, iconBg: 'bg-amber-100 dark:bg-amber-900/30', iconColor: 'text-amber-600 dark:text-amber-400' },
    { title: 'Avg. Early Out %', value: `${stats.avgEarlyOutPct}%`, icon: LogOut, iconBg: 'bg-purple-100 dark:bg-purple-900/30', iconColor: 'text-purple-600 dark:text-purple-400' },
    { title: 'Casual Leave', value: stats.casualLeaveCount, icon: Briefcase, iconBg: 'bg-cyan-100 dark:bg-cyan-900/30', iconColor: 'text-cyan-600 dark:text-cyan-400' },
    { title: 'Sick Leave', value: stats.sickLeaveCount, icon: Briefcase, iconBg: 'bg-pink-100 dark:bg-pink-900/30', iconColor: 'text-pink-600 dark:text-pink-400' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4">
      {widgets.map((widget) => {
        const Icon = widget.icon;
        return (
          <Card key={widget.title} className="p-4 hover:border-[#94cb3d] transition-colors">
            <div className="flex items-start justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${widget.iconBg} ${widget.iconColor}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
              {widget.title}
            </p>
            <p className="mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-50">
              {widget.value}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
