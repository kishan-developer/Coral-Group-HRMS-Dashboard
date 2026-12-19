export type AttendanceStatus = 'Present' | 'Absent' | 'Leave' | 'Late' | 'Early Out' | 'Not Marked';
export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';

export interface DailyAttendanceRow {
  id: string;
  userId?: string;
  empId: string;
  name: string;
  avatar: string;
  department: string;
  shift: string;
  shiftStart: string; // HH:mm
  shiftEnd: string;
  inTime: string | null;
  outTime: string | null;
  totalHours: string;
  status: AttendanceStatus;
  employmentType: EmploymentType;
  needsRegularization: boolean;
  regularizationReason?: string;
  location?: string;
}

export const DEPARTMENTS = ['All Departments'];
export const EMPLOYEES = ['All Employees'];
export const SHIFTS = ['All Shifts', 'General', 'Morning', 'Evening', 'Night'];
export const STATUSES: Array<AttendanceStatus | 'All'> = ['All', 'Present', 'Absent', 'Leave', 'Late', 'Early Out', 'Not Marked'];
export const EMPLOYMENT_TYPES = ['All Types', 'Full-Time', 'Part-Time', 'Contract', 'Intern'];

export const STATUS_COLORS: Record<AttendanceStatus, { badge: 'success' | 'warning' | 'error' | 'info' | 'default'; dot: string; text: string }> = {
  Present: { badge: 'success', dot: 'bg-green-500', text: 'text-green-600 dark:text-green-400' },
  Absent: { badge: 'error', dot: 'bg-red-500', text: 'text-red-600 dark:text-red-400' },
  Leave: { badge: 'info', dot: 'bg-blue-500', text: 'text-blue-600 dark:text-blue-400' },
  Late: { badge: 'warning', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  'Early Out': { badge: 'warning', dot: 'bg-orange-500', text: 'text-orange-600 dark:text-orange-400' },
  'Not Marked': { badge: 'default', dot: 'bg-zinc-400', text: 'text-zinc-500 dark:text-zinc-400' },
};

export const DAILY_ROWS: DailyAttendanceRow[] = [];
