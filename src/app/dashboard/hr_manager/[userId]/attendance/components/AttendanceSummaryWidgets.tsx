'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { UserCheck, UserX, Briefcase, Timer, LogOut, ArrowUpRight, LucideIcon } from 'lucide-react';

export interface AttendanceSummaryData {
  totalEmployees: number;
  totalPresent: number;
  totalAbsent: number;
  totalLeave: number;
  lateComers: number;
  earlyOuts: number;
  activeNow: number;
}

interface Widget {
  title: string;
  count: number;
  sublabel: string;
  positive: boolean;
  href: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

export default function AttendanceSummaryWidgets({
  summary,
}: {
  summary: AttendanceSummaryData;
}) {
  const params = useParams();
  const userId = String(params?.userId || '');
  const base = `/dashboard/hr_manager/${userId}`;

  const widgets: Widget[] = [
    {
      title: 'Total Present',
      count: summary.totalPresent,
      sublabel: `${summary.activeNow} currently checked in`,
      positive: true,
      href: `${base}/attendance/daily?status=present`,
      icon: UserCheck,
      iconBg: 'bg-green-100 dark:bg-green-900/30',
      iconColor: 'text-green-600 dark:text-green-400',
    },
    {
      title: 'Total Absent',
      count: summary.totalAbsent,
      sublabel: `Out of ${summary.totalEmployees} active staff`,
      positive: summary.totalAbsent === 0,
      href: `${base}/attendance/daily?status=absent`,
      icon: UserX,
      iconBg: 'bg-red-100 dark:bg-red-900/30',
      iconColor: 'text-red-600 dark:text-red-400',
    },
    {
      title: 'Total Leave',
      count: summary.totalLeave,
      sublabel: 'On approved leave today',
      positive: true,
      href: `${base}/leave/requests`,
      icon: Briefcase,
      iconBg: 'bg-blue-100 dark:bg-blue-900/30',
      iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      title: 'Late Comers',
      count: summary.lateComers,
      sublabel: 'Flagged late punch-ins',
      positive: summary.lateComers === 0,
      href: `${base}/attendance/daily?status=late`,
      icon: Timer,
      iconBg: 'bg-amber-100 dark:bg-amber-900/30',
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      title: 'Early Outs',
      count: summary.earlyOuts,
      sublabel: 'Checked out before 5:00 PM',
      positive: summary.earlyOuts === 0,
      href: `${base}/attendance/daily?status=early-out`,
      icon: LogOut,
      iconBg: 'bg-purple-100 dark:bg-purple-900/30',
      iconColor: 'text-purple-600 dark:text-purple-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {widgets.map((w) => {
        const Icon = w.icon;
        return (
          <Link
            key={w.title}
            href={w.href}
            className="group bg-white dark:bg-zinc-900 rounded-sm border border-zinc-200 dark:border-zinc-800 p-5 hover:border-[#94cb3d] hover:shadow-sm transition-all"
          >
            <div className="flex items-start justify-between">
              <div className={`flex h-11 w-11 items-center justify-center rounded-sm ${w.iconBg} ${w.iconColor}`}>
                <Icon className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="mt-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
              {w.title}
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
              {w.count}
            </p>
            <p
              className={`mt-1 text-xs font-medium ${
                w.positive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {w.sublabel}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
