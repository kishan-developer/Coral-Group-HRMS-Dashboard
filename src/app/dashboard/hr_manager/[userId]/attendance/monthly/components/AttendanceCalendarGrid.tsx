'use client';

import { Fragment, useState } from 'react';
import Card from '@/components/ui/Card/Card';

export type CalendarDayStatus = 'present' | 'absent' | 'leave' | 'late' | 'early-out' | 'weekly-off' | 'holiday' | 'none';

export interface CalendarDaySummary {
  date: number;
  status: CalendarDayStatus;
  inTime?: string;
  outTime?: string;
  hours?: string;
}

interface AttendanceCalendarGridProps {
  selectedMonth: Date;
  days?: CalendarDaySummary[];
  onDayClick: (day: number) => void;
}

const statusColors: Record<CalendarDayStatus, string> = {
  present: 'bg-green-500 text-white',
  absent: 'bg-red-500 text-white',
  leave: 'bg-blue-500 text-white',
  late: 'bg-amber-500 text-white',
  'early-out': 'bg-orange-500 text-white',
  'weekly-off': 'bg-zinc-400 text-white',
  holiday: 'bg-zinc-600 text-white',
  none: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200',
};

const statusLabels: Record<CalendarDayStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  leave: 'Leave',
  late: 'Late',
  'early-out': 'Early Out',
  'weekly-off': 'Weekly Off',
  holiday: 'Holiday',
  none: 'Click to inspect',
};

export default function AttendanceCalendarGrid({
  selectedMonth,
  days,
  onDayClick,
}: AttendanceCalendarGridProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const daysInMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate();
  const monthData: CalendarDaySummary[] =
    days && days.length > 0
      ? days
      : Array.from({ length: daysInMonth }, (_, i) => {
          const d = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), i + 1);
          return {
            date: i + 1,
            status: d.getDay() === 0 ? 'weekly-off' : 'none',
          };
        });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const startDay = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1).getDay();

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Attendance Calendar - {monthNames[selectedMonth.getMonth()]} {selectedMonth.getFullYear()}
        </h3>
        <div className="flex items-center gap-4 text-xs flex-wrap">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-zinc-600 dark:text-zinc-400">Present</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-red-500" />
            <span className="text-zinc-600 dark:text-zinc-400">Absent</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-blue-500" />
            <span className="text-zinc-600 dark:text-zinc-400">Leave</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-amber-500" />
            <span className="text-zinc-600 dark:text-zinc-400">Late</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-zinc-400" />
            <span className="text-zinc-600 dark:text-zinc-400">Weekly Off</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-zinc-600" />
            <span className="text-zinc-600 dark:text-zinc-400">Holiday</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="text-center text-[10px] font-medium text-zinc-500 dark:text-zinc-400 py-1.5">
            {day}
          </div>
        ))}

        {Array.from({ length: startDay }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}

        {monthData.map((day) => (
          <Fragment key={day.date}>
            <div
              className={`aspect-square rounded-md ${statusColors[day.status]} cursor-pointer hover:scale-105 hover:shadow-md transition-all relative flex flex-col items-center justify-center border border-white/10`}
              onClick={() => onDayClick(day.date)}
              onMouseEnter={() => setHoveredDay(day.date)}
              onMouseLeave={() => setHoveredDay(null)}
            >
              <span className="text-xs font-semibold">{day.date}</span>

              {hoveredDay === day.date && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] rounded-md shadow-lg whitespace-nowrap z-10">
                  <div className="font-medium">{statusLabels[day.status]}</div>
                  {day.inTime && day.outTime && (
                    <div className="mt-0.5 text-zinc-300 dark:text-zinc-700">
                      {day.inTime} - {day.outTime}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Fragment>
        ))}
      </div>
    </Card>
  );
}
