'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X, CheckSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AssigneeOption,
  CATEGORY_OPTIONS,
  ROLE_WORKSPACE_META,
  STATUS_COLUMNS,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TaskTargetRole,
  WorkspaceRole,
  toDateKey,
} from './types';

interface TaskFormModalProps {
  open: boolean;
  role: WorkspaceRole;
  currentUserId: string;
  assignees: AssigneeOption[];
  initialTask?: TaskItem | null;
  defaultDueDate?: string;
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onSubmit: (payload: any, taskId?: string) => Promise<void>;
}

export default function TaskFormModal({
  open,
  role,
  currentUserId,
  assignees,
  initialTask,
  defaultDueDate,
  defaultStatus = 'todo',
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const meta = ROLE_WORKSPACE_META[role];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>(meta.defaultCategory);
  const [targetRole, setTargetRole] = useState<TaskTargetRole>(role);
  const [assignedTo, setAssignedTo] = useState(currentUserId);
  const [startDate, setStartDate] = useState(toDateKey(new Date()));
  const [dueDate, setDueDate] = useState(defaultDueDate || toDateKey(new Date()));
  const [estimatedHours, setEstimatedHours] = useState('');
  const [recurrence, setRecurrence] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none');
  const [tagsText, setTagsText] = useState('');
  const [checklist, setChecklist] = useState<{ title: string; completed: boolean }[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setStatus(initialTask.status || 'todo');
      setPriority(initialTask.priority || 'medium');
      setCategory(initialTask.category || meta.defaultCategory);
      setTargetRole(initialTask.targetRole || role);
      setAssignedTo(initialTask.assignedTo || currentUserId);
      setStartDate(initialTask.startDate ? toDateKey(initialTask.startDate) : toDateKey(new Date()));
      setDueDate(initialTask.dueDate ? toDateKey(initialTask.dueDate) : toDateKey(new Date()));
      setEstimatedHours(initialTask.estimatedHours ? String(initialTask.estimatedHours) : '');
      setRecurrence(initialTask.recurrence || 'none');
      setTagsText((initialTask.tags || []).join(', '));
      setChecklist(
        (initialTask.checklist || []).map((c) => ({ title: c.title, completed: c.completed }))
      );
    } else {
      setTitle('');
      setDescription('');
      setStatus(defaultStatus || 'todo');
      setPriority('medium');
      setCategory(meta.defaultCategory);
      setTargetRole(role);
      setAssignedTo(currentUserId);
      setStartDate(toDateKey(new Date()));
      setDueDate(defaultDueDate || toDateKey(new Date()));
      setEstimatedHours('');
      setRecurrence('none');
      setTagsText('');
      setChecklist([]);
    }
    setNewSubtask('');
  }, [open, initialTask, defaultDueDate, defaultStatus, role, currentUserId, meta.defaultCategory]);

  if (!open) return null;

  const handleAddSubtask = () => {
    if (!newSubtask.trim()) return;
    setChecklist((prev) => [...prev, { title: newSubtask.trim(), completed: false }]);
    setNewSubtask('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    setSaving(true);
    try {
      await onSubmit(
        {
          title: title.trim(),
          description: description.trim(),
          status,
          priority,
          category,
          targetRole: meta.canSelectTargetRole ? targetRole : role,
          assignedTo: meta.canAssignOthers ? assignedTo : currentUserId,
          startDate,
          dueDate,
          estimatedHours: estimatedHours ? Number(estimatedHours) : 0,
          recurrence,
          tags: tagsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          checklist,
        },
        initialTask?._id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <div>
            <h2 className="text-base text-zinc-900 dark:text-zinc-50">
              {initialTask ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-[11px] text-zinc-500">
              Schedule task details, subtasks, priority, and assignee
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finalize monthly attendance verification"
              className="w-full px-3.5 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add deliverables, context, or instructions..."
              className="w-full px-3.5 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              >
                {STATUS_COLUMNS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Due Date *
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Recurrence
              </label>
              <select
                value={recurrence}
                onChange={(e) =>
                  setRecurrence(e.target.value as 'none' | 'daily' | 'weekly' | 'monthly')
                }
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {meta.canAssignOthers && (
              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Assign To
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                >
                  {assignees.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {meta.canSelectTargetRole && (
              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Role Visibility Scope
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value as TaskTargetRole)}
                  className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                >
                  <option value="all">All Roles (Company-Wide)</option>
                  <option value="superadmin">Super Admin</option>
                  <option value="hr_manager">HR Manager</option>
                  <option value="accounts">Accounts & Payroll</option>
                  <option value="support">Support Desk</option>
                  <option value="employee">Employee</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Estimated Hours
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="e.g. 4"
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="e.g. payroll, urgent, Q4"
              className="w-full px-3.5 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
            />
          </div>

          {/* Subtask Checklist Builder */}
          <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <label className="flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
              <CheckSquare className="h-3.5 w-3.5 text-[#94cb3d]" />
              <span>Subtask Checklist ({checklist.length})</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a subtask step and press Add..."
                className="flex-1 px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              />
              <Button type="button" variant="secondary" size="sm" onClick={handleAddSubtask}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
            {checklist.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                {checklist.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800 text-xs"
                  >
                    <span className="truncate text-zinc-700 dark:text-zinc-300">{item.title}</span>
                    <button
                      type="button"
                      onClick={() => setChecklist((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={saving}>
              {initialTask ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
