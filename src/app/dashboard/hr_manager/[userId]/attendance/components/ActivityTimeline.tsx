'use client';

import { useEffect, useState } from 'react';
import { LogIn, LogOut, Coffee, ClipboardCheck, RefreshCw, LucideIcon } from 'lucide-react';
import Card from '@/components/ui/Card/Card';
import axiosInstance from '@/lib/axiosInstance';

type ActivityType = 'punch-in' | 'punch-out' | 'break' | 'regularization' | 'shift-change';

interface Activity {
  id: string;
  type: ActivityType;
  name: string;
  message: string;
  time: string;
}

const typeConfig: Record<ActivityType, { icon: LucideIcon; color: string }> = {
  'punch-in': { icon: LogIn, color: 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400' },
  'punch-out': { icon: LogOut, color: 'text-zinc-600 bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-300' },
  break: { icon: Coffee, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400' },
  regularization: { icon: ClipboardCheck, color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400' },
  'shift-change': { icon: RefreshCw, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400' },
};

export default function ActivityTimeline() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchActivities = async () => {
      try {
        const res = await axiosInstance.get('/attendance/recent-activities');
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        if (mounted) {
          setActivities(
            rows.map((r: any, idx: number) => {
              const rawType = String(r.type || 'punch-in').toLowerCase();
              const validType: ActivityType =
                rawType === 'punch-out' || rawType === 'break' || rawType === 'regularization' || rawType === 'shift-change'
                  ? (rawType as ActivityType)
                  : 'punch-in';
              return {
                id: String(r._id || r.id || idx),
                type: validType,
                name: r.name || r.employeeName || 'Employee',
                message: r.message || r.action || 'updated attendance',
                time: r.time || (r.timestamp ? new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'),
              };
            })
          );
        }
      } catch {
        if (mounted) setActivities([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchActivities();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Activity Timeline</h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Today&apos;s attendance events</p>
      </div>

      {loading ? (
        <p className="text-xs text-zinc-400 py-6 text-center">Loading activity timeline...</p>
      ) : activities.length === 0 ? (
        <p className="text-xs text-zinc-400 py-6 text-center">No attendance events recorded today.</p>
      ) : (
        <div className="relative">
          <span className="absolute left-[18px] top-2 bottom-2 w-px bg-zinc-200 dark:bg-zinc-800" aria-hidden />
          <ul className="space-y-4">
            {activities.map((a) => {
              const cfg = typeConfig[a.type] || typeConfig['punch-in'];
              const Icon = cfg.icon;
              return (
                <li key={a.id} className="relative flex gap-3">
                  <div className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full ring-4 ring-white dark:ring-zinc-900 ${cfg.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0 pt-1">
                    <p className="text-sm text-zinc-900 dark:text-zinc-50">
                      <span className="font-semibold">{a.name}</span>{' '}
                      <span className="text-zinc-600 dark:text-zinc-400">{a.message}</span>
                    </p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{a.time}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
