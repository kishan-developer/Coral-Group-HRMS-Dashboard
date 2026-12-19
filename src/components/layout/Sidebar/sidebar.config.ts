import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Monitor,
  Package,
  Receipt,
  Scale,
  Settings,
  ShieldCheck,
  Target,
  UserCheck,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';

export type Permission =
  | 'overview'
  | 'team'
  | 'attendance'
  | 'leave'
  | 'performance'
  | 'payroll'
  | 'recruitment'
  | 'training'
  | 'assets'
  | 'reports';

export type NavItem = {
  name: string;
  href: string;
  icon: React.ElementType;
  permission?: Permission;
  pageId?: string;
  children?: NavItem[];
};

export type Role = 'superadmin' | 'hr_manager' | 'accounts' | 'support' | 'employee';

export const superadminNavigation: NavItem[] = [
  {
    name: 'Overview',
    href: '/dashboard/superadmin/:userId/overview',
    icon: LayoutDashboard,
    pageId: 'dashboard',
  },
  {
    name: 'Notifications',
    href: '/dashboard/superadmin/:userId/notifications',
    icon: Bell,
    pageId: 'notifications',
  },
  {
    name: 'Approvals Center',
    href: '/dashboard/superadmin/:userId/approvals',
    icon: ClipboardCheck,
    pageId: 'approvals',
  },
  {
    name: 'Tasks & Calendar',
    href: '/dashboard/superadmin/:userId/tasks',
    icon: CheckSquare,
    children: [
      { name: 'Task Manager', href: '/dashboard/superadmin/:userId/tasks', icon: CheckSquare, pageId: 'tasks' },
      { name: 'Advanced Calendar', href: '/dashboard/superadmin/:userId/calendar', icon: Calendar, pageId: 'calendar' },
    ],
  },
  {
    name: 'Users',
    href: '/dashboard/superadmin/:userId/users',
    icon: Users,
    children: [
      { name: 'All Users', href: '/dashboard/superadmin/:userId/users', icon: Users, pageId: 'users' },
      { name: 'Create User', href: '/dashboard/superadmin/:userId/users/create', icon: UserPlus, pageId: 'users' },
      { name: 'Onboarding Links', href: '/dashboard/hr_manager/:userId/onboarding', icon: Briefcase, pageId: 'onboarding' },
    ],
  },
  {
    name: 'Companies',
    href: '/dashboard/superadmin/:userId/companies',
    icon: Building2,
    children: [
      { name: 'All Companies', href: '/dashboard/superadmin/:userId/companies', icon: Building2, pageId: 'companies' },
      { name: 'Create Company', href: '/dashboard/superadmin/:userId/companies/create', icon: Building2, pageId: 'companies' },
    ],
  },
  {
    name: 'Sites & Locations',
    href: '/dashboard/superadmin/:userId/locations',
    icon: MapPin,
    pageId: 'locations',
  },
  {
    name: 'Roles & Permissions',
    href: '/dashboard/superadmin/:userId/roles',
    icon: ShieldCheck,
    children: [
      { name: 'Role Management', href: '/dashboard/superadmin/:userId/roles', icon: ShieldCheck, pageId: 'roles' },
      { name: 'Create Role', href: '/dashboard/superadmin/:userId/roles/create', icon: ShieldCheck, pageId: 'roles' },
      { name: 'Access Control Matrix', href: '/dashboard/superadmin/:userId/access-control', icon: Lock, pageId: 'access-control' },
    ],
  },
  {
    name: 'Operations',
    href: '/dashboard/superadmin/:userId/assets',
    icon: Package,
    children: [
      { name: 'Assets', href: '/dashboard/superadmin/:userId/assets', icon: Package, pageId: 'assets' },
      { name: 'Leave Setup', href: '/dashboard/superadmin/:userId/leave-setup', icon: CalendarClock, pageId: 'leave-setup' },
    ],
  },
  {
    name: 'Reports & Logs',
    href: '/dashboard/superadmin/:userId/reports',
    icon: BarChart3,
    children: [
      { name: 'Reports', href: '/dashboard/superadmin/:userId/reports', icon: BarChart3, pageId: 'reports' },
      { name: 'Master Data', href: '/dashboard/superadmin/:userId/master', icon: Layers, pageId: 'master' },
      { name: 'Audit Logs', href: '/dashboard/superadmin/:userId/audit-logs', icon: FileText, pageId: 'audit-logs' },
    ],
  },
  {
    name: 'Profile',
    href: '/dashboard/superadmin/:userId/profile',
    icon: UserCircle,
  },
  {
    name: 'Settings',
    href: '/dashboard/superadmin/:userId/settings',
    icon: Settings,
    children: [
      { name: 'General Settings', href: '/dashboard/superadmin/:userId/settings', icon: Settings, pageId: 'settings' },
      { name: 'Security Center', href: '/dashboard/superadmin/:userId/security', icon: Lock, pageId: 'security' },
    ],
  },
  {
    name: 'User Guide',
    href: '/dashboard/superadmin/:userId/user-guide',
    icon: BookOpen,
    pageId: 'user-guide',
  },
];

export const hrManagerNavigation: NavItem[] = [
  {
    name: 'Overview',
    href: '/dashboard/hr_manager/:userId/overview',
    icon: LayoutDashboard,
    permission: 'overview',
  },
  {
    name: 'Notifications',
    href: '/dashboard/hr_manager/:userId/notifications',
    icon: Bell,
  },
  {
    name: 'Approvals Center',
    href: '/dashboard/hr_manager/:userId/approvals',
    icon: ClipboardCheck,
  },
  {
    name: 'Tasks & Calendar',
    href: '/dashboard/hr_manager/:userId/tasks',
    icon: CheckSquare,
    children: [
      { name: 'Task Manager', href: '/dashboard/hr_manager/:userId/tasks', icon: CheckSquare },
      { name: 'Advanced Calendar', href: '/dashboard/hr_manager/:userId/calendar', icon: Calendar },
    ],
  },
  {
    name: 'Employees & Team',
    href: '/dashboard/hr_manager/:userId/employees',
    icon: Users,
    permission: 'team',
    children: [
      { name: 'All Employees', href: '/dashboard/hr_manager/:userId/employees', icon: Users },
      { name: 'Add Employee', href: '/dashboard/hr_manager/:userId/employees/add', icon: UserPlus },
      { name: 'Documents', href: '/dashboard/hr_manager/:userId/employees/documents', icon: FileCheck2 },
      { name: 'Team Directory', href: '/dashboard/hr_manager/:userId/team', icon: UserCheck },
    ],
  },
  {
    name: 'Onboarding',
    href: '/dashboard/hr_manager/:userId/onboarding',
    icon: Briefcase,
    children: [
      { name: 'Joining Links', href: '/dashboard/hr_manager/:userId/onboarding', icon: Briefcase },
      { name: 'Form Submissions', href: '/dashboard/hr_manager/:userId/onboarding/submissions', icon: FileText },
    ],
  },
  {
    name: 'Attendance',
    href: '/dashboard/hr_manager/:userId/attendance',
    icon: Clock,
    permission: 'attendance',
    children: [
      { name: 'Attendance Overview', href: '/dashboard/hr_manager/:userId/attendance', icon: Clock },
      { name: 'Daily Attendance', href: '/dashboard/hr_manager/:userId/attendance/daily', icon: Clock },
      { name: 'Monthly Calendar', href: '/dashboard/hr_manager/:userId/attendance/monthly', icon: Calendar },
      { name: 'Shifts & Rosters', href: '/dashboard/hr_manager/:userId/attendance/shifts', icon: CalendarClock },
      { name: 'Regularization', href: '/dashboard/hr_manager/:userId/attendance/regularization', icon: ClipboardCheck },
      { name: 'Attendance Reports', href: '/dashboard/hr_manager/:userId/attendance/reports', icon: BarChart3 },
    ],
  },
  {
    name: 'Leave Management',
    href: '/dashboard/hr_manager/:userId/leave',
    icon: ClipboardList,
    permission: 'leave',
    children: [
      { name: 'Leave Overview', href: '/dashboard/hr_manager/:userId/leave', icon: ClipboardList },
      { name: 'Leave Requests', href: '/dashboard/hr_manager/:userId/leave/requests', icon: ClipboardCheck },
      { name: 'Leave Types', href: '/dashboard/hr_manager/:userId/leave/types', icon: Layers },
      { name: 'Leave Policy', href: '/dashboard/hr_manager/:userId/leave/policy', icon: ShieldCheck },
      { name: 'Leave Reports', href: '/dashboard/hr_manager/:userId/leave/reports', icon: BarChart3 },
    ],
  },
  {
    name: 'Payroll & Expenses',
    href: '/dashboard/hr_manager/:userId/payroll',
    icon: Wallet,
    permission: 'payroll',
    children: [
      { name: 'Payroll Overview', href: '/dashboard/hr_manager/:userId/payroll', icon: Wallet },
      { name: 'Salary Structure', href: '/dashboard/hr_manager/:userId/payroll/structure', icon: Layers },
      { name: 'Monthly Payroll', href: '/dashboard/hr_manager/:userId/payroll/monthly', icon: CreditCard },
      { name: 'Payslips', href: '/dashboard/hr_manager/:userId/payroll/payslips', icon: FileText },
      { name: 'Reimbursements', href: '/dashboard/hr_manager/:userId/payroll/reimbursement', icon: Receipt },
      { name: 'Payroll Reports', href: '/dashboard/hr_manager/:userId/payroll/reports', icon: BarChart3 },
      { name: 'Expenses', href: '/dashboard/hr_manager/:userId/expenses', icon: Receipt },
      { name: 'Expense Claims', href: '/dashboard/hr_manager/:userId/expenses/claims', icon: ClipboardList },
      { name: 'Expense Policies', href: '/dashboard/hr_manager/:userId/expenses/policies', icon: ShieldCheck },
    ],
  },
  {
    name: 'Performance',
    href: '/dashboard/hr_manager/:userId/performance',
    icon: Target,
    permission: 'performance',
    children: [
      { name: 'Performance Overview', href: '/dashboard/hr_manager/:userId/performance', icon: Target },
      { name: 'Goals & OKRs', href: '/dashboard/hr_manager/:userId/performance/goals', icon: Target },
      { name: 'Appraisals', href: '/dashboard/hr_manager/:userId/performance/appraisal', icon: ClipboardList },
      { name: 'Performance Reports', href: '/dashboard/hr_manager/:userId/performance/reports', icon: BarChart3 },
    ],
  },
  {
    name: 'Recruitment',
    href: '/dashboard/hr_manager/:userId/recruitment',
    icon: Briefcase,
    permission: 'recruitment',
    children: [
      { name: 'Overview', href: '/dashboard/hr_manager/:userId/recruitment', icon: Briefcase },
      { name: 'Job Openings', href: '/dashboard/hr_manager/:userId/recruitment/jobs', icon: Briefcase },
      { name: 'Candidates', href: '/dashboard/hr_manager/:userId/recruitment/candidates', icon: Users },
      { name: 'Interviews', href: '/dashboard/hr_manager/:userId/recruitment/interview', icon: ClipboardList },
    ],
  },
  {
    name: 'Training',
    href: '/dashboard/hr_manager/:userId/training',
    icon: GraduationCap,
    permission: 'training',
    children: [
      { name: 'Training Overview', href: '/dashboard/hr_manager/:userId/training', icon: GraduationCap },
      { name: 'Courses', href: '/dashboard/hr_manager/:userId/training/courses', icon: BookOpen },
      { name: 'Calendar', href: '/dashboard/hr_manager/:userId/training/calendar', icon: Calendar },
    ],
  },
  {
    name: 'Assets',
    href: '/dashboard/hr_manager/:userId/assets',
    icon: Package,
    permission: 'assets',
    children: [
      { name: 'Assets Overview', href: '/dashboard/hr_manager/:userId/assets', icon: Package },
      { name: 'Inventory', href: '/dashboard/hr_manager/:userId/assets/inventory', icon: Layers },
      { name: 'Assign Assets', href: '/dashboard/hr_manager/:userId/assets/assign', icon: UserCheck },
    ],
  },
  {
    name: 'Reports',
    href: '/dashboard/hr_manager/:userId/reports',
    icon: BarChart3,
    permission: 'reports',
    children: [
      { name: 'All Reports', href: '/dashboard/hr_manager/:userId/reports', icon: BarChart3 },
      { name: 'Daily Report', href: '/dashboard/hr_manager/:userId/reports/daily', icon: Clock },
      { name: 'Monthly Report', href: '/dashboard/hr_manager/:userId/reports/monthly', icon: Calendar },
      { name: 'Yearly Report', href: '/dashboard/hr_manager/:userId/reports/yearly', icon: FileSpreadsheet },
      { name: 'GPS Report', href: '/dashboard/hr_manager/:userId/reports/gps', icon: MapPin },
      { name: 'Desk Attendance', href: '/dashboard/hr_manager/:userId/reports/desk-attendance', icon: Monitor },
      { name: 'Staff Log', href: '/dashboard/hr_manager/:userId/reports/staff-log', icon: FileText },
      { name: 'Master Report', href: '/dashboard/hr_manager/:userId/reports/master', icon: Layers },
    ],
  },
  {
    name: 'Profile',
    href: '/dashboard/hr_manager/:userId/profile',
    icon: UserCircle,
  },
  {
    name: 'Settings',
    href: '/dashboard/hr_manager/:userId/settings',
    icon: Settings,
    children: [
      { name: 'General', href: '/dashboard/hr_manager/:userId/settings', icon: Settings },
      { name: 'Company', href: '/dashboard/hr_manager/:userId/settings/company', icon: Building2 },
      { name: 'Roles', href: '/dashboard/hr_manager/:userId/settings/roles', icon: ShieldCheck },
      { name: 'Permissions', href: '/dashboard/hr_manager/:userId/settings/permissions', icon: Lock },
      { name: 'Policies', href: '/dashboard/hr_manager/:userId/settings/policies', icon: FileText },
      { name: 'Integrations', href: '/dashboard/hr_manager/:userId/settings/integrations', icon: Wrench },
    ],
  },
  {
    name: 'User Guide',
    href: '/dashboard/hr_manager/:userId/user-guide',
    icon: BookOpen,
  },
];

export const accountsNavigation: NavItem[] = [
  {
    name: 'Overview',
    href: '/dashboard/accounts/:userId/overview',
    icon: LayoutDashboard,
  },
  {
    name: 'Notifications',
    href: '/dashboard/accounts/:userId/notifications',
    icon: Bell,
  },
  {
    name: 'Tasks & Calendar',
    href: '/dashboard/accounts/:userId/tasks',
    icon: CheckSquare,
    children: [
      { name: 'Task Manager', href: '/dashboard/accounts/:userId/tasks', icon: CheckSquare },
      { name: 'Advanced Calendar', href: '/dashboard/accounts/:userId/calendar', icon: Calendar },
    ],
  },
  {
    name: 'Payroll',
    href: '/dashboard/accounts/:userId/payroll',
    icon: Wallet,
    children: [
      { name: 'Payroll Overview', href: '/dashboard/accounts/:userId/payroll', icon: Wallet },
      { name: 'Salary Structure', href: '/dashboard/accounts/:userId/payroll/structure', icon: Layers },
      { name: 'Salary Components', href: '/dashboard/accounts/:userId/salary-components', icon: CreditCard },
      { name: 'Monthly Payroll', href: '/dashboard/accounts/:userId/payroll/monthly', icon: Calendar },
      { name: 'Payslips', href: '/dashboard/accounts/:userId/payroll/payslips', icon: FileText },
      { name: 'Reimbursements', href: '/dashboard/accounts/:userId/payroll/reimbursement', icon: Receipt },
    ],
  },
  {
    name: 'Expenses & Loans',
    href: '/dashboard/accounts/:userId/expenses',
    icon: Receipt,
    children: [
      { name: 'Expenses Overview', href: '/dashboard/accounts/:userId/expenses', icon: Receipt },
      { name: 'Expense Claims', href: '/dashboard/accounts/:userId/expenses/claims', icon: ClipboardList },
      { name: 'Expense Policies', href: '/dashboard/accounts/:userId/expenses/policies', icon: ShieldCheck },
      { name: 'Employee Loans', href: '/dashboard/accounts/:userId/loans', icon: Landmark },
    ],
  },
  {
    name: 'Tax & Compliance',
    href: '/dashboard/accounts/:userId/tax-management',
    icon: Scale,
    children: [
      { name: 'Tax Management', href: '/dashboard/accounts/:userId/tax-management', icon: Scale },
      { name: 'Compliance', href: '/dashboard/accounts/:userId/compliance', icon: ShieldCheck },
    ],
  },
  {
    name: 'Reports',
    href: '/dashboard/accounts/:userId/reports',
    icon: BarChart3,
    children: [
      { name: 'All Reports', href: '/dashboard/accounts/:userId/reports', icon: BarChart3 },
      { name: 'Financial Reports', href: '/dashboard/accounts/:userId/reports/financial', icon: BarChart3 },
      { name: 'Payroll Reports', href: '/dashboard/accounts/:userId/reports/payroll', icon: FileSpreadsheet },
      { name: 'Expense Reports', href: '/dashboard/accounts/:userId/reports/expense', icon: Receipt },
    ],
  },
  {
    name: 'Profile',
    href: '/dashboard/accounts/:userId/profile',
    icon: UserCircle,
  },
  {
    name: 'Settings',
    href: '/dashboard/accounts/:userId/settings',
    icon: Settings,
  },
];

export const supportNavigation: NavItem[] = [
  {
    name: 'Overview',
    href: '/dashboard/support/:userId/overview',
    icon: LayoutDashboard,
  },
  {
    name: 'Notifications',
    href: '/dashboard/support/:userId/notifications',
    icon: Bell,
  },
  {
    name: 'Tasks & Calendar',
    href: '/dashboard/support/:userId/tasks',
    icon: CheckSquare,
    children: [
      { name: 'Task Manager', href: '/dashboard/support/:userId/tasks', icon: CheckSquare },
      { name: 'Advanced Calendar', href: '/dashboard/support/:userId/calendar', icon: Calendar },
    ],
  },
  {
    name: 'Support Desk',
    href: '/dashboard/support/:userId/tickets',
    icon: FileText,
    children: [
      { name: 'All Tickets', href: '/dashboard/support/:userId/tickets', icon: FileText },
      { name: 'Employee Requests', href: '/dashboard/support/:userId/requests', icon: ClipboardList },
      { name: 'Technical Requests', href: '/dashboard/support/:userId/technical', icon: Wrench },
      { name: 'Live Chat', href: '/dashboard/support/:userId/live-chat', icon: MessageSquare },
    ],
  },
  {
    name: 'Knowledge & Updates',
    href: '/dashboard/support/:userId/knowledge-base',
    icon: BookOpen,
    children: [
      { name: 'Knowledge Base', href: '/dashboard/support/:userId/knowledge-base', icon: BookOpen },
      { name: 'Announcements', href: '/dashboard/support/:userId/announcements', icon: Megaphone },
    ],
  },
  {
    name: 'Employees',
    href: '/dashboard/support/:userId/users',
    icon: Users,
  },
  {
    name: 'Attendance',
    href: '/dashboard/support/:userId/attendance',
    icon: Clock,
    children: [
      { name: 'Attendance View', href: '/dashboard/support/:userId/attendance', icon: Clock },
      { name: 'Attendance Manage', href: '/dashboard/support/:userId/attendance/manage', icon: ClipboardCheck },
    ],
  },
  {
    name: 'Reports',
    href: '/dashboard/support/:userId/reports',
    icon: BarChart3,
  },
  {
    name: 'Profile',
    href: '/dashboard/support/:userId/profile',
    icon: UserCircle,
  },
  {
    name: 'Settings',
    href: '/dashboard/support/:userId/settings',
    icon: Settings,
  },
];

export const employeeNavigation: NavItem[] = [
  {
    name: 'Overview',
    href: '/dashboard/employee/:userId/overview',
    icon: LayoutDashboard,
  },
  {
    name: 'Task Manager',
    href: '/dashboard/employee/:userId/tasks',
    icon: CheckSquare,
  },
  {
    name: 'Calendar',
    href: '/dashboard/employee/:userId/calendar',
    icon: Calendar,
  },
  {
    name: 'Attendance',
    href: '/dashboard/employee/:userId/attendance',
    icon: Clock,
  },
  {
    name: 'Leave',
    href: '/dashboard/employee/:userId/leave',
    icon: ClipboardList,
  },
  {
    name: 'Payslips',
    href: '/dashboard/employee/:userId/payslips',
    icon: FileText,
  },
  {
    name: 'Notifications',
    href: '/dashboard/employee/:userId/notifications',
    icon: Bell,
  },
  {
    name: 'Profile',
    href: '/dashboard/employee/:userId/profile',
    icon: UserCircle,
  },
  {
    name: 'Settings',
    href: '/dashboard/employee/:userId/settings',
    icon: Settings,
  },
];
