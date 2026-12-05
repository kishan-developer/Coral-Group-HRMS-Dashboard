'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  Kanban,
  List,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import ChartCard from '@/components/ui/Card/ChartCard';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import TaskCalendarView from './TaskCalendarView';
import TaskFormModal from './TaskFormModal';
import TaskDetailDrawer from './TaskDetailDrawer';
import {
  AssigneeOption,
  CATEGORY_OPTIONS,
  PRIORITY_META,
  ROLE_WORKSPACE_META,
  STATUS_COLUMNS,
  TaskItem,
  TaskStatus,
  TaskSummary,
  WorkspaceRole,
  isTaskOverdue,
  toDateKey,
} from './types';

type ViewMode = 'kanban' | 'list' | 'calendar' | 'analytics';

interface TaskManagerWorkspaceProps {
  role: WorkspaceRole;
  userId: string;
  initialView?: ViewMode;
}

export default function TaskManagerWorkspace({
  role,
  userId,
  initialView = 'kanban',
}: TaskManagerWorkspaceProps) {
  const meta = ROLE_WORKSPACE_META[role];

  const [viewMode, setViewMode] = useState<ViewMode>(initialView);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [summary, setSummary] = useState<TaskSummary>({
    total: 0,
    todo: 0,
    inProgress: 0,
    inReview: 0,
    completed: 0,
    blocked: 0,
    overdue: 0,
    dueToday: 0,
    completionRate: 0,
  });
  const [assignees, setAssignees] = useState<AssigneeOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Role-wise filters
  const [activeScope, setActiveScope] = useState(meta.scopes[0].id);
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [targetRoleFilter, setTargetRoleFilter] = useState('all');

  // Modals / Drawer
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState<string | undefined>(undefined);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (activeScope === 'my' || activeScope === 'created') {
        params.scope = activeScope;
      }
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (role === 'superadmin' && targetRoleFilter !== 'all') {
        params.targetRole = targetRoleFilter;
      }
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await axiosInstance.get('/tasks', { params });
      if (res.data?.success && res.data?.data) {
        const list: TaskItem[] = res.data.data.tasks || [];
        setTasks(list);
        if (res.data.data.summary) setSummary(res.data.data.summary);

        // Keep open drawer in sync
        setSelectedTask((prev) =>
          prev ? list.find((t) => t._id === prev._id) || null : null
        );
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Failed to load tasks',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [activeScope, priorityFilter, categoryFilter, targetRoleFilter, searchTerm, role]);

  const fetchAssignees = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/tasks/assignees');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setAssignees(res.data.data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchAssignees();
  }, [fetchAssignees]);

  const visibleTasks = useMemo(() => {
    const todayKey = toDateKey(new Date());
    if (activeScope === 'overdue') {
      return tasks.filter((t) => isTaskOverdue(t));
    }
    if (activeScope === 'today') {
      return tasks.filter((t) => toDateKey(t.dueDate) === todayKey);
    }
    return tasks;
  }, [tasks, activeScope]);

  const handleSaveTask = async (payload: any, taskId?: string) => {
    try {
      if (taskId) {
        await axiosInstance.put(`/tasks/${taskId}`, payload);
        showToast('Task updated successfully');
      } else {
        await axiosInstance.post('/tasks', payload);
        showToast('Task created successfully');
      }
      await fetchTasks();
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Failed to save task',
        'error'
      );
    }
  };

  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      await axiosInstance.patch(`/tasks/${taskId}/status`, { status });
      await fetchTasks();
      showToast('Status updated');
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Status update failed', 'error');
    }
  };

  const handleToggleChecklist = async (taskId: string, itemId: string) => {
    try {
      await axiosInstance.patch(`/tasks/${taskId}/checklist/${itemId}`);
      await fetchTasks();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to toggle subtask', 'error');
    }
  };

  const handleAddComment = async (taskId: string, text: string) => {
    try {
      await axiosInstance.post(`/tasks/${taskId}/comments`, { text });
      await fetchTasks();
      showToast('Comment posted');
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to post comment', 'error');
    }
  };

  const handleUpdateHours = async (taskId: string, loggedHours: number, progress: number) => {
    try {
      await axiosInstance.put(`/tasks/${taskId}`, { loggedHours, progress });
      await fetchTasks();
      showToast('Progress updated');
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update progress', 'error');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await axiosInstance.delete(`/tasks/${taskId}`);
      setSelectedTask(null);
      await fetchTasks();
      showToast('Task deleted');
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Delete failed',
        'error'
      );
    }
  };

  const openCreateModal = (opts?: { dueDate?: string; status?: TaskStatus }) => {
    setEditingTask(null);
    setDefaultDueDate(opts?.dueDate || toDateKey(new Date()));
    setDefaultStatus(opts?.status || 'todo');
    setFormOpen(true);
  };

  const handleExportCsv = () => {
    const headers = ['Title', 'Status', 'Priority', 'Category', 'Assignee', 'Role Scope', 'Due Date', 'Progress %'];
    const rows = visibleTasks.map((t) => [
      `"${(t.title || '').replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      t.category,
      `"${(t.assigneeName || '').replace(/"/g, '""')}"`,
      t.targetRole,
      toDateKey(t.dueDate),
      t.progress,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hrms-tasks-${role}-${toDateKey(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported tasks CSV');
  };

  const statusChartData = useMemo(
    () =>
      STATUS_COLUMNS.map((col) => ({
        label: col.label,
        value: visibleTasks.filter((t) => t.status === col.id).length,
      })),
    [visibleTasks]
  );

  const priorityChartData = useMemo(
    () => [
      { label: 'Low', value: visibleTasks.filter((t) => t.priority === 'low').length, color: '#94cb3d' },
      { label: 'Medium', value: visibleTasks.filter((t) => t.priority === 'medium').length, color: '#3b82f6' },
      { label: 'High', value: visibleTasks.filter((t) => t.priority === 'high').length, color: '#f59e0b' },
      { label: 'Urgent', value: visibleTasks.filter((t) => t.priority === 'urgent').length, color: '#ef4444' },
    ].filter((d) => d.value > 0),
    [visibleTasks]
  );

  const workloadByAssignee = useMemo(() => {
    const map: Record<string, { name: string; total: number; completed: number }> = {};
    for (const t of visibleTasks) {
      const name = t.assigneeName || 'Unassigned';
      if (!map[name]) map[name] = { name, total: 0, completed: 0 };
      map[name].total += 1;
      if (t.status === 'completed') map[name].completed += 1;
    }
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [visibleTasks]);

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-xs flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-red-600'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl text-zinc-900 dark:text-zinc-50 tracking-tight">
              {meta.title}
            </h1>
            <Badge variant="brand" className="uppercase">
              {role.replace('_', ' ')}
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchTasks}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </Button>
          <Button size="sm" onClick={() => openCreateModal()}>
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </Button>
        </div>
      </div>

      {/* Live KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Total Tasks</p>
            <p className="text-xl text-zinc-900 dark:text-zinc-50 mt-1 tabular-nums">
              {summary.total}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">{summary.todo} to do</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">In Progress</p>
            <p className="text-xl text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
              {summary.inProgress}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">{summary.inReview} in review</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Due Today</p>
            <p className="text-xl text-amber-500 mt-1 tabular-nums">{summary.dueToday}</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">Active deadlines</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Overdue</p>
            <p className="text-xl text-red-500 mt-1 tabular-nums">{summary.overdue}</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">{summary.blocked} blocked</p>
          </CardContent>
        </Card>

        <Card className="col-span-2 lg:col-span-1">
          <CardContent className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Completion</p>
            <p className="text-xl text-[#94cb3d] mt-1 tabular-nums">
              {summary.completionRate}%
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">{summary.completed} completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Scope Tabs + View Switcher + Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Role-Wise Scope Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {meta.scopes.map((sc) => {
              const active = activeScope === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScope(sc.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-xs'
                      : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-[#94cb3d]'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          {/* 4-Mode View Switcher */}
          <div className="inline-flex rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1 shadow-2xs">
            {(
              [
                { id: 'kanban', label: 'Board', icon: Kanban },
                { id: 'list', label: 'Table', icon: List },
                { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
                { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              ] as { id: ViewMode; label: string; icon: React.ElementType }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                    active
                      ? 'bg-[#94cb3d] text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Multi-Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white dark:bg-zinc-900 p-3.5 rounded-sm border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tasks, assignee, tags..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
          >
            <option value="all">All Categories</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          {role === 'superadmin' ? (
            <select
              value={targetRoleFilter}
              onChange={(e) => setTargetRoleFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
            >
              <option value="all">All Role Scopes</option>
              <option value="superadmin">Super Admin</option>
              <option value="hr_manager">HR Manager</option>
              <option value="accounts">Accounts</option>
              <option value="support">Support</option>
              <option value="employee">Employee</option>
            </select>
          ) : (
            <div className="flex items-center justify-end text-xs text-zinc-500 px-2 tabular-nums">
              {visibleTasks.length} task(s) visible
            </div>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3 text-zinc-500">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#94cb3d] border-t-transparent" />
            <p className="text-xs">Loading live tasks from database...</p>
          </div>
        </div>
      ) : (
        <>
          {/* 1. KANBAN BOARD VIEW */}
          {viewMode === 'kanban' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
              {STATUS_COLUMNS.map((col) => {
                const colTasks = visibleTasks.filter((t) => t.status === col.id);
                return (
                  <div
                    key={col.id}
                    className="rounded-sm border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-900/50 p-3 flex flex-col min-h-[420px]"
                  >
                    <div className="flex items-center justify-between px-1 pb-3 mb-2 border-b border-zinc-200/70 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${col.dotClass}`} />
                        <span className="text-xs text-zinc-900 dark:text-zinc-100">
                          {col.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 tabular-nums">
                          {colTasks.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCreateModal({ status: col.id })}
                        title={`Add task to ${col.label}`}
                        className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-800 hover:bg-[#94cb3d] hover:text-white flex items-center justify-center text-zinc-500 transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {colTasks.length === 0 ? (
                        <div className="text-center py-8 text-[11px] text-zinc-400">
                          No tasks
                        </div>
                      ) : (
                        colTasks.map((task) => {
                          const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                          const overdue = isTaskOverdue(task);
                          return (
                            <div
                              key={task._id}
                              onClick={() => setSelectedTask(task)}
                              className={`p-3.5 rounded-sm bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 border-l-4 ${pMeta.borderClass} shadow-2xs hover:shadow-md hover:border-[#94cb3d] transition-all cursor-pointer space-y-2.5`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] ${pMeta.badgeClass}`}
                                >
                                  {pMeta.label}
                                </span>
                                {overdue && (
                                  <span className="text-[10px] text-red-500 flex items-center gap-0.5">
                                    <AlertCircle className="h-3 w-3" />
                                    Overdue
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">
                                {task.title}
                              </p>

                              {/* Progress Bar */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] text-zinc-500">
                                  <span>Progress</span>
                                  <span className="tabular-nums">{task.progress}%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#94cb3d]"
                                    style={{ width: `${task.progress}%` }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[10px] text-zinc-500">
                                <span className="inline-flex items-center gap-1 truncate max-w-[110px]">
                                  <User className="h-3 w-3 shrink-0" />
                                  {task.assigneeName || 'Unassigned'}
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  {task.checklist?.length > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <CheckSquare className="h-3 w-3" />
                                      {task.checklist.filter((c) => c.completed).length}/
                                      {task.checklist.length}
                                    </span>
                                  )}
                                  {task.comments?.length > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <MessageSquare className="h-3 w-3" />
                                      {task.comments.length}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-[10px] text-zinc-400">
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="h-3 w-3" />
                                  {new Date(task.dueDate).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                  })}
                                </span>
                                <select
                                  value={task.status}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    handleStatusChange(task._id, e.target.value as TaskStatus)
                                  }
                                  className="px-1.5 py-0.5 rounded-sm border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-[10px] text-zinc-700 dark:text-zinc-300"
                                >
                                  {STATUS_COLUMNS.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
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

          {/* 2. ADVANCED TABLE LIST VIEW */}
          {viewMode === 'list' && (
            <Card>
              <CardContent className="p-0">
                {visibleTasks.length === 0 ? (
                  <div className="text-center py-14 space-y-3">
                    <CheckSquare className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto" />
                    <p className="text-sm text-zinc-500">No tasks found for the current filters</p>
                    <Button size="sm" onClick={() => openCreateModal()}>
                      <Plus className="h-4 w-4" />
                      Create First Task
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                        <tr>
                          <th className="px-5 py-3.5 text-[11px] uppercase text-zinc-500">Task</th>
                          <th className="px-5 py-3.5 text-[11px] uppercase text-zinc-500">Assignee</th>
                          <th className="px-5 py-3.5 text-[11px] uppercase text-zinc-500">Priority</th>
                          <th className="px-5 py-3.5 text-[11px] uppercase text-zinc-500">Status</th>
                          <th className="px-5 py-3.5 text-[11px] uppercase text-zinc-500">Progress</th>
                          <th className="px-5 py-3.5 text-[11px] uppercase text-zinc-500">Due Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                        {visibleTasks.map((task) => {
                          const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                          const overdue = isTaskOverdue(task);
                          return (
                            <tr
                              key={task._id}
                              onClick={() => setSelectedTask(task)}
                              className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 cursor-pointer"
                            >
                              <td className="px-5 py-3.5">
                                <p className="text-xs text-zinc-900 dark:text-zinc-100">
                                  {task.title}
                                </p>
                                <p className="text-[11px] text-zinc-500 capitalize">
                                  {task.category} · {task.targetRole}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">
                                {task.assigneeName || 'Unassigned'}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] ${pMeta.badgeClass}`}
                                >
                                  {pMeta.label}
                                </span>
                              </td>
                              <td
                                className="px-5 py-3.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  value={task.status}
                                  onChange={(e) =>
                                    handleStatusChange(task._id, e.target.value as TaskStatus)
                                  }
                                  className="px-2.5 py-1 rounded-sm border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-800 dark:text-zinc-200"
                                >
                                  {STATUS_COLUMNS.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-2">
                                  <div className="w-20 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                                    <div
                                      className="h-full bg-[#94cb3d]"
                                      style={{ width: `${task.progress}%` }}
                                    />
                                  </div>
                                  <span className="text-[11px] text-zinc-600 dark:text-zinc-400 tabular-nums">
                                    {task.progress}%
                                  </span>
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-xs tabular-nums">
                                <span className={overdue ? 'text-red-500' : 'text-zinc-600 dark:text-zinc-400'}>
                                  {new Date(task.dueDate).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 3. ADVANCED CALENDAR VIEW */}
          {viewMode === 'calendar' && (
            <TaskCalendarView
              tasks={visibleTasks}
              onSelectTask={(task) => setSelectedTask(task)}
              onCreateOnDate={(dateIso) => openCreateModal({ dueDate: dateIso })}
            />
          )}

          {/* 4. ROLE ANALYTICS VIEW */}
          {viewMode === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ChartCard title="Tasks by Workflow Status">
                <BarChart data={statusChartData} height={260} />
              </ChartCard>

              <ChartCard title="Priority Distribution">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
                  <PieChart data={priorityChartData} size={220} />
                  <div className="space-y-2.5">
                    {priorityChartData.map((d) => (
                      <div key={d.label} className="flex items-center gap-2.5 text-xs">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: d.color }}
                        />
                        <span className="text-zinc-700 dark:text-zinc-300 w-16">{d.label}</span>
                        <span className="text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {d.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </ChartCard>

              <ChartCard title="Workload & Completion by Assignee" className="lg:col-span-2">
                {workloadByAssignee.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8">
                    No tasks assigned yet to analyze workload.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {workloadByAssignee.map((row) => {
                      const pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
                      return (
                        <div key={row.name} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-800 dark:text-zinc-200">{row.name}</span>
                            <span className="text-zinc-500 tabular-nums">
                              {row.completed}/{row.total} completed ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#94cb3d]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ChartCard>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Task Modal */}
      <TaskFormModal
        open={formOpen}
        role={role}
        currentUserId={userId}
        assignees={assignees}
        initialTask={editingTask}
        defaultDueDate={defaultDueDate}
        defaultStatus={defaultStatus}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
      />

      {/* Slide-Over Task Detail Drawer */}
      <TaskDetailDrawer
        task={selectedTask}
        role={role}
        currentUserId={userId}
        onClose={() => setSelectedTask(null)}
        onEdit={(task) => {
          setEditingTask(task);
          setFormOpen(true);
        }}
        onDelete={handleDeleteTask}
        onStatusChange={handleStatusChange}
        onToggleChecklist={handleToggleChecklist}
        onAddComment={handleAddComment}
        onUpdateHours={handleUpdateHours}
      />
    </div>
  );
}
