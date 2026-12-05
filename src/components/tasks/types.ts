export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'completed' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskCategory =
  | 'general'
  | 'hr'
  | 'payroll'
  | 'support'
  | 'operations'
  | 'compliance'
  | 'meeting';
export type TaskTargetRole =
  | 'all'
  | 'superadmin'
  | 'hr_manager'
  | 'accounts'
  | 'support'
  | 'employee';

export type WorkspaceRole = 'superadmin' | 'hr_manager' | 'accounts' | 'support' | 'employee';

export interface TaskChecklistItem {
  _id?: string;
  title: string;
  completed: boolean;
}

export interface TaskComment {
  _id?: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  text: string;
  createdAt: string;
}

export interface TaskItem {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  targetRole: TaskTargetRole;
  department?: string;
  startDate?: string;
  dueDate: string;
  completedAt?: string;
  assignedTo?: string;
  assigneeName?: string;
  assigneeEmail?: string;
  assigneeRole?: string;
  createdBy: string;
  creatorName?: string;
  creatorRole?: string;
  tags: string[];
  checklist: TaskChecklistItem[];
  comments: TaskComment[];
  progress: number;
  estimatedHours?: number;
  loggedHours?: number;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  createdAt: string;
  updatedAt: string;
}

export interface TaskSummary {
  total: number;
  todo: number;
  inProgress: number;
  inReview: number;
  completed: number;
  blocked: number;
  overdue: number;
  dueToday: number;
  completionRate: number;
}

export interface AssigneeOption {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  designation: string;
  employeeId: string;
}

export const STATUS_COLUMNS: {
  id: TaskStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}[] = [
  {
    id: 'todo',
    label: 'To Do',
    badgeClass: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    dotClass: 'bg-zinc-400',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    dotClass: 'bg-blue-500',
  },
  {
    id: 'in_review',
    label: 'In Review',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'completed',
    label: 'Completed',
    badgeClass: 'bg-[#94cb3d]/15 text-[#94cb3d]',
    dotClass: 'bg-[#94cb3d]',
  },
  {
    id: 'blocked',
    label: 'Blocked',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    dotClass: 'bg-red-500',
  },
];

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string; borderClass: string }
> = {
  low: {
    label: 'Low',
    badgeClass: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
    borderClass: 'border-l-zinc-400',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    borderClass: 'border-l-blue-500',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    borderClass: 'border-l-amber-500',
  },
  urgent: {
    label: 'Urgent',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    borderClass: 'border-l-red-500',
  },
};

export const CATEGORY_OPTIONS: { value: TaskCategory; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'hr', label: 'HR & Onboarding' },
  { value: 'payroll', label: 'Payroll & Finance' },
  { value: 'support', label: 'Support Desk' },
  { value: 'operations', label: 'Operations' },
  { value: 'compliance', label: 'Compliance & Audit' },
  { value: 'meeting', label: 'Meeting / Milestone' },
];

export const ROLE_WORKSPACE_META: Record<
  WorkspaceRole,
  {
    title: string;
    subtitle: string;
    canAssignOthers: boolean;
    canSelectTargetRole: boolean;
    defaultCategory: TaskCategory;
    scopes: { id: string; label: string }[];
  }
> = {
  superadmin: {
    title: 'Enterprise Task & Calendar Command Center',
    subtitle: 'Orchestrate cross-department tasks, deadlines, and milestones across every role.',
    canAssignOthers: true,
    canSelectTargetRole: true,
    defaultCategory: 'operations',
    scopes: [
      { id: 'all', label: 'All Organization' },
      { id: 'my', label: 'My Tasks' },
      { id: 'overdue', label: 'Overdue' },
    ],
  },
  hr_manager: {
    title: 'HR Operations Task Manager & Calendar',
    subtitle: 'Assign onboarding, attendance, appraisal, and people-ops tasks across your workforce.',
    canAssignOthers: true,
    canSelectTargetRole: true,
    defaultCategory: 'hr',
    scopes: [
      { id: 'team', label: 'HR & Team Tasks' },
      { id: 'my', label: 'Assigned to Me' },
      { id: 'created', label: 'Created by Me' },
      { id: 'overdue', label: 'Overdue' },
    ],
  },
  accounts: {
    title: 'Accounts & Payroll Task Scheduler',
    subtitle: 'Track monthly payroll runs, tax compliance deadlines, reimbursements, and finance audits.',
    canAssignOthers: true,
    canSelectTargetRole: false,
    defaultCategory: 'payroll',
    scopes: [
      { id: 'team', label: 'Finance & Payroll' },
      { id: 'my', label: 'Assigned to Me' },
      { id: 'created', label: 'Created by Me' },
      { id: 'overdue', label: 'Overdue' },
    ],
  },
  support: {
    title: 'Support Desk Task & SLA Calendar',
    subtitle: 'Coordinate ticket follow-ups, IT maintenance schedules, and employee request SLAs.',
    canAssignOthers: true,
    canSelectTargetRole: false,
    defaultCategory: 'support',
    scopes: [
      { id: 'team', label: 'Support Queue' },
      { id: 'my', label: 'Assigned to Me' },
      { id: 'created', label: 'Created by Me' },
      { id: 'overdue', label: 'Overdue' },
    ],
  },
  employee: {
    title: 'My Tasks & Personal Schedule Calendar',
    subtitle: 'Stay on top of assigned deliverables, checklists, and personal work deadlines.',
    canAssignOthers: false,
    canSelectTargetRole: false,
    defaultCategory: 'general',
    scopes: [
      { id: 'my', label: 'My Tasks' },
      { id: 'today', label: 'Due Today' },
      { id: 'overdue', label: 'Overdue' },
    ],
  },
};

export const isTaskOverdue = (task: TaskItem) => {
  if (task.status === 'completed' || !task.dueDate) return false;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) < todayStart;
};

export const toDateKey = (dateInput: string | Date) => {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
