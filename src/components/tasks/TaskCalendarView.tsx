'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  AlertCircle,
  CheckCircle2,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  PRIORITY_META,
  STATUS_COLUMNS,
  TaskItem,
  isTaskOverdue,
  toDateKey,
} from './types';

interface TaskCalendarViewProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
  onCreateOnDate: (dateIso: string) => void;
}

type CalendarMode = 'month' | 'week' | 'agenda';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TaskCalendarView({
  tasks,
  onSelectTask,
  onCreateOnDate,
}: TaskCalendarViewProps) {
  const [mode, setMode] = useState<CalendarMode>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDayKey, setSelectedDayKey] = useState(() => toDateKey(new Date()));

  const todayKey = toDateKey(new Date());

  const tasksByDate = useMemo(() => {
    const map: Record<string, TaskItem[]> = {};
    for (const task of tasks) {
      const key = toDateKey(task.dueDate);
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(task);
    }
    return map;
  }, [tasks]);

  // Month grid cells (6 rows x 7 cols = 42 days)
  const monthDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const startDate = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      return {
        date: d,
        key: toDateKey(d),
        inCurrentMonth: d.getMonth() === month,
      };
    });
  }, [cursor]);

  // Week grid cells (7 days starting Sunday of cursor's week)
  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        date: d,
        key: toDateKey(d),
      };
    });
  }, [cursor]);

  // Agenda grouped sorted dates
  const agendaGroups = useMemo(() => {
    const keys = Object.keys(tasksByDate).sort();
    return keys.map((key) => ({
      key,
      date: new Date(`${key}T00:00:00`),
      items: tasksByDate[key],
    }));
  }, [tasksByDate]);

  const navigate = (dir: -1 | 1) => {
    const next = new Date(cursor);
    if (mode === 'week') {
      next.setDate(cursor.getDate() + dir * 7);
    } else {
      next.setMonth(cursor.getMonth() + dir);
    }
    setCursor(next);
  };

  const goToday = () => {
    const now = new Date();
    setCursor(now);
    setSelectedDayKey(toDateKey(now));
  };

  const selectedDayTasks = tasksByDate[selectedDayKey] || [];

  const headerTitle =
    mode === 'week'
      ? `${weekDays[0].date.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        })} – ${weekDays[6].date.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}`
      : cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4">
      {/* Calendar Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-sm border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)} title="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToday}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => navigate(1)} title="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="ml-2 text-sm sm:text-base text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#94cb3d]" />
            <span>{headerTitle}</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Calendar View Switcher */}
          <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1">
            {(
              [
                { id: 'month', label: 'Month' },
                { id: 'week', label: 'Week' },
                { id: 'agenda', label: 'Agenda' },
              ] as { id: CalendarMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                  mode === tab.id
                    ? 'bg-[#94cb3d] text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button size="sm" onClick={() => onCreateOnDate(selectedDayKey || todayKey)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Schedule Task</span>
          </Button>
        </div>
      </div>

      {/* MONTH VIEW */}
      {mode === 'month' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-9 rounded-sm border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-[11px] uppercase tracking-wider text-zinc-500"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* 42 Day Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {monthDays.map(({ date, key, inCurrentMonth }) => {
                const dayTasks = tasksByDate[key] || [];
                const isToday = key === todayKey;
                const isSelected = key === selectedDayKey;

                return (
                  <div
                    key={key}
                    onClick={() => setSelectedDayKey(key)}
                    className={`min-h-[104px] p-2 transition-colors cursor-pointer group ${
                      !inCurrentMonth
                        ? 'bg-zinc-50/50 dark:bg-zinc-950/40 text-zinc-400'
                        : 'bg-white dark:bg-zinc-900'
                    } ${
                      isSelected
                        ? 'ring-2 ring-inset ring-[#94cb3d]/70 bg-[#94cb3d]/5'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs tabular-nums ${
                          isToday
                            ? 'bg-[#94cb3d] text-white'
                            : inCurrentMonth
                            ? 'text-zinc-800 dark:text-zinc-200'
                            : 'text-zinc-400'
                        }`}
                      >
                        {date.getDate()}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDayKey(key);
                          onCreateOnDate(key);
                        }}
                        title={`Add task for ${key}`}
                        className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-md flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 hover:bg-[#94cb3d] hover:text-white text-zinc-500 transition-all cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      {dayTasks.slice(0, 3).map((task) => {
                        const overdue = isTaskOverdue(task);
                        const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                        return (
                          <button
                            key={task._id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTask(task);
                            }}
                            className={`w-full text-left px-1.5 py-1 rounded-md border-l-2 text-[10px] truncate transition-colors cursor-pointer ${
                              pMeta.borderClass
                            } ${
                              task.status === 'completed'
                                ? 'bg-[#94cb3d]/10 text-zinc-500 line-through'
                                : overdue
                                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-[#94cb3d]/15'
                            }`}
                          >
                            {task.title}
                          </button>
                        );
                      })}
                      {dayTasks.length > 3 && (
                        <div className="text-[10px] text-[#94cb3d] px-1">
                          +{dayTasks.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Day Inspector Panel */}
          <div className="xl:col-span-3 rounded-sm border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-xs flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                  Selected Date
                </p>
                <p className="text-sm text-zinc-900 dark:text-zinc-50 mt-0.5">
                  {new Date(`${selectedDayKey}T00:00:00`).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => onCreateOnDate(selectedDayKey)}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5 max-h-[540px]">
              {selectedDayTasks.length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <CalendarIcon className="h-8 w-8 text-zinc-300 dark:text-zinc-700 mx-auto" />
                  <p className="text-xs text-zinc-500">No tasks scheduled on this day</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onCreateOnDate(selectedDayKey)}
                  >
                    Schedule a Task
                  </Button>
                </div>
              ) : (
                selectedDayTasks.map((task) => {
                  const statusMeta = STATUS_COLUMNS.find((s) => s.id === task.status);
                  const priorityMeta = PRIORITY_META[task.priority];
                  return (
                    <div
                      key={task._id}
                      onClick={() => onSelectTask(task)}
                      className={`p-3 rounded-sm border border-zinc-200/80 dark:border-zinc-800 border-l-4 ${priorityMeta.borderClass} bg-zinc-50/70 dark:bg-zinc-950/50 hover:border-[#94cb3d] transition-all cursor-pointer space-y-2`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-zinc-900 dark:text-zinc-100 leading-snug">
                          {task.title}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] shrink-0 ${priorityMeta.badgeClass}`}
                        >
                          {priorityMeta.label}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span className="inline-flex items-center gap-1 truncate">
                          <User className="h-3 w-3" />
                          {task.assigneeName || 'Unassigned'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] ${statusMeta?.badgeClass}`}>
                          {statusMeta?.label}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {mode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map(({ date, key }) => {
            const dayTasks = tasksByDate[key] || [];
            const isToday = key === todayKey;
            return (
              <div
                key={key}
                className={`rounded-sm border bg-white dark:bg-zinc-900 p-3 min-h-[340px] flex flex-col ${
                  isToday
                    ? 'border-[#94cb3d] ring-1 ring-[#94cb3d]/40'
                    : 'border-zinc-200/80 dark:border-zinc-800'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-zinc-100 dark:border-zinc-800">
                  <div>
                    <p className="text-[10px] uppercase text-zinc-500">
                      {WEEKDAYS[date.getDay()]}
                    </p>
                    <p
                      className={`text-sm tabular-nums ${
                        isToday ? 'text-[#94cb3d]' : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {date.getDate()} {date.toLocaleDateString('en-IN', { month: 'short' })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreateOnDate(key)}
                    className="w-6 h-6 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-[#94cb3d] hover:text-white flex items-center justify-center text-zinc-500 transition-colors cursor-pointer"
                    title="Add task"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {dayTasks.length === 0 ? (
                    <p className="text-[11px] text-zinc-400 text-center py-6">No tasks</p>
                  ) : (
                    dayTasks.map((task) => {
                      const pMeta = PRIORITY_META[task.priority];
                      return (
                        <div
                          key={task._id}
                          onClick={() => onSelectTask(task)}
                          className={`p-2.5 rounded-sm border border-zinc-200/80 dark:border-zinc-800 border-l-4 ${pMeta.borderClass} bg-zinc-50/70 dark:bg-zinc-950/60 hover:border-[#94cb3d] transition-all cursor-pointer space-y-1.5`}
                        >
                          <p className="text-xs text-zinc-900 dark:text-zinc-100 line-clamp-2">
                            {task.title}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-zinc-500">
                            <span className="truncate">{task.assigneeName}</span>
                            <span>{task.progress}%</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AGENDA TIMELINE VIEW */}
      {mode === 'agenda' && (
        <div className="rounded-sm border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs space-y-5">
          {agendaGroups.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <CalendarIcon className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto" />
              <p className="text-sm text-zinc-500">No upcoming tasks on the schedule</p>
              <Button size="sm" onClick={() => onCreateOnDate(todayKey)}>
                <Plus className="h-4 w-4" />
                Create First Task
              </Button>
            </div>
          ) : (
            agendaGroups.map((group) => {
              const isToday = group.key === todayKey;
              return (
                <div key={group.key} className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-900 dark:text-zinc-100">
                        {group.date.toLocaleDateString('en-IN', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                      {isToday && <Badge variant="brand">Today</Badge>}
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      {group.items.length} task(s)
                    </span>
                  </div>

                  <div className="space-y-2">
                    {group.items.map((task) => {
                      const overdue = isTaskOverdue(task);
                      const statusMeta = STATUS_COLUMNS.find((s) => s.id === task.status);
                      const pMeta = PRIORITY_META[task.priority];
                      return (
                        <div
                          key={task._id}
                          onClick={() => onSelectTask(task)}
                          className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-sm border border-zinc-200/80 dark:border-zinc-800 border-l-4 ${pMeta.borderClass} bg-zinc-50/50 dark:bg-zinc-950/50 hover:border-[#94cb3d] transition-all cursor-pointer`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {task.status === 'completed' ? (
                              <CheckCircle2 className="h-4 w-4 text-[#94cb3d] shrink-0" />
                            ) : overdue ? (
                              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                            ) : (
                              <Clock className="h-4 w-4 text-zinc-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs text-zinc-900 dark:text-zinc-100 truncate">
                                {task.title}
                              </p>
                              <p className="text-[11px] text-zinc-500 truncate">
                                {task.assigneeName || 'Unassigned'} · {task.category} ·{' '}
                                {task.progress}% complete
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] ${pMeta.badgeClass}`}
                            >
                              {pMeta.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] ${statusMeta?.badgeClass}`}
                            >
                              {statusMeta?.label}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
