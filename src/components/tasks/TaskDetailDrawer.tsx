'use client';

import React, { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Clock,
  Edit3,
  MessageSquare,
  Send,
  Square,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  PRIORITY_META,
  STATUS_COLUMNS,
  TaskItem,
  TaskStatus,
  WorkspaceRole,
  isTaskOverdue,
} from './types';

interface TaskDetailDrawerProps {
  task: TaskItem | null;
  role: WorkspaceRole;
  currentUserId: string;
  onClose: () => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (taskId: string) => Promise<void>;
  onStatusChange: (taskId: string, status: TaskStatus) => Promise<void>;
  onToggleChecklist: (taskId: string, itemId: string) => Promise<void>;
  onAddComment: (taskId: string, text: string) => Promise<void>;
  onUpdateHours: (taskId: string, loggedHours: number, progress: number) => Promise<void>;
}

export default function TaskDetailDrawer({
  task,
  role,
  currentUserId,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onToggleChecklist,
  onAddComment,
  onUpdateHours,
}: TaskDetailDrawerProps) {
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [hoursInput, setHoursInput] = useState('');
  const [progressInput, setProgressInput] = useState<number | null>(null);

  if (!task) return null;

  const canDelete = role !== 'employee' || task.createdBy === currentUserId;
  const overdue = isTaskOverdue(task);
  const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const effectiveProgress = progressInput !== null ? progressInput : task.progress;

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      await onAddComment(task._id, commentText.trim());
      setCommentText('');
    } finally {
      setPosting(false);
    }
  };

  const handleSaveMetrics = async () => {
    const hrs = hoursInput !== '' ? Number(hoursInput) : Number(task.loggedHours || 0);
    await onUpdateHours(task._id, hrs, effectiveProgress);
    setHoursInput('');
    setProgressInput(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-lg h-full bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${pMeta.badgeClass}`}>
              {pMeta.label} Priority
            </span>
            {overdue && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-red-500/15 text-red-600 dark:text-red-400">
                Overdue
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" onClick={() => onEdit(task)} title="Edit task">
              <Edit3 className="h-4 w-4" />
            </Button>
            {canDelete && (
              <Button
                variant="outline"
                size="icon"
                onClick={() => onDelete(task._id)}
                title="Delete task"
                className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={onClose} title="Close">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <h2 className="text-lg text-zinc-900 dark:text-zinc-50 leading-snug">{task.title}</h2>
            {task.description && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                {task.description}
              </p>
            )}
          </div>

          {/* Quick Status Selector */}
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Status</p>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_COLUMNS.map((col) => {
                const active = task.status === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onStatusChange(task._id, col.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-xs'
                        : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-[#94cb3d]'
                    }`}
                  >
                    {col.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 text-xs">
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 text-[#94cb3d] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] text-zinc-500 uppercase">Assignee</p>
                <p className="text-zinc-900 dark:text-zinc-100 truncate">
                  {task.assigneeName || 'Unassigned'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-[#94cb3d] shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] text-zinc-500 uppercase">Due Date</p>
                <p className="text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {new Date(task.dueDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Clock className="h-4 w-4 text-[#94cb3d] shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] text-zinc-500 uppercase">Hours</p>
                <p className="text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {task.loggedHours || 0}h / {task.estimatedHours || 0}h est
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Tag className="h-4 w-4 text-[#94cb3d] shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] text-zinc-500 uppercase">Category / Role</p>
                <p className="text-zinc-900 dark:text-zinc-100 capitalize">
                  {task.category} · {task.targetRole}
                </p>
              </div>
            </div>
          </div>

          {/* Progress & Time Tracking */}
          <div className="p-4 rounded-sm border border-zinc-200/80 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-700 dark:text-zinc-300">Completion Progress</span>
              <span className="text-[#94cb3d] tabular-nums">{effectiveProgress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-[#94cb3d] rounded-full transition-all"
                style={{ width: `${effectiveProgress}%` }}
              />
            </div>

            {task.checklist.length === 0 && (
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={effectiveProgress}
                onChange={(e) => setProgressInput(Number(e.target.value))}
                className="w-full accent-[#94cb3d]"
              />
            )}

            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={0}
                step="0.5"
                value={hoursInput}
                onChange={(e) => setHoursInput(e.target.value)}
                placeholder={`Logged hrs (${task.loggedHours || 0})`}
                className="flex-1 px-3 py-1.5 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950"
              />
              <Button size="sm" variant="secondary" onClick={handleSaveMetrics}>
                Update Progress
              </Button>
            </div>
          </div>

          {/* Checklist Subtasks */}
          {task.checklist.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 text-[#94cb3d]" />
                <span>
                  Subtasks ({task.checklist.filter((c) => c.completed).length}/{task.checklist.length})
                </span>
              </p>
              <div className="space-y-1.5">
                {task.checklist.map((item) => (
                  <button
                    key={item._id || item.title}
                    type="button"
                    onClick={() => item._id && onToggleChecklist(task._id, item._id)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 hover:border-[#94cb3d] text-left text-xs transition-colors cursor-pointer"
                  >
                    {item.completed ? (
                      <CheckSquare className="h-4 w-4 text-[#94cb3d] shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-zinc-400 shrink-0" />
                    )}
                    <span
                      className={
                        item.completed
                          ? 'line-through text-zinc-400'
                          : 'text-zinc-800 dark:text-zinc-200'
                      }
                    >
                      {item.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {task.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Comments Feed */}
          <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <p className="text-xs text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-[#94cb3d]" />
              <span>Activity Comments ({task.comments?.length || 0})</span>
            </p>

            <div className="space-y-2.5">
              {(task.comments || []).length === 0 ? (
                <p className="text-xs text-zinc-400">No comments yet. Start the discussion below.</p>
              ) : (
                task.comments.map((c, idx) => (
                  <div
                    key={c._id || idx}
                    className="p-3 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-900 dark:text-zinc-100">
                        {c.authorName}{' '}
                        <span className="text-zinc-400 uppercase text-[10px]">({c.authorRole})</span>
                      </span>
                      <span className="text-zinc-400 tabular-nums">
                        {new Date(c.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">{c.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Sticky Add Comment Input */}
        <form
          onSubmit={handleCommentSubmit}
          className="p-4 border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex items-center gap-2"
        >
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment or status update..."
            className="flex-1 px-3.5 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
          />
          <Button type="submit" size="sm" isLoading={posting}>
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
